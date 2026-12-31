import * as THREE from 'three';
import { wrap } from '../../actors/player';
import type { Mood } from '../../actors/wardrobe';
import { mainkan, sfx, suaraDialog } from '../../core/audio';
import { layar, tulisanTombol as T } from '../../core/setelan';
import { DERMAGA, walkHeight, type P2 } from '../../world/layout';
import { bayanganBesar, ikanBesar, peluk, pikulFarel, riakBesar, tongkat } from '../bendaSampingan';
import { DARATAN, siMbahDiDermaga, type AksiSiMbah } from '../lakonSampingan';
import { turunDuduk } from '../mainan';
import { AIR, HADAP_KALI, Pancing } from '../mancing';
import { Pemeran, bacaan } from '../pemeran';
import { OPSI_SIMBAH, RAK_JORAN, hapusTanda, tandai } from '../sampingan';
import { bersihkan } from './benda';
import type { Buat, Orang } from './jenis';

// Mancing Bareng Rizky: mencari riak besar, sambaran pertama yang lepas, tarik ulur tiga babak, lalu Si Mbah di atas dermaga.
/** Joran kedua milik Rizky yang sedang dipegang Farel. `akhir` dipanggil temuan.ts sesudah semua badan digerakkan, juga selama cutscene. */
export const serah: { joran: boolean; dipakai: boolean; akhir: ((dt: number) => void) | null } = { joran: false, dipakai: false, akhir: null };
const DEKAT = 1.5, JAUH = 5.6, /** Selisih lemparan yang masih kena (m), dan tambahannya tiap kali luput. */ KENA = 0.8, LONGGAR = 0.3;
/** Tempat riaknya: jarak dari tepi dermaga dan geserannya ke samping. */
const RIAK: [number, number][] = [[3.5, 0.6], [2.4, -0.8], [4.8, 0.2], [3, 1.1], [4.2, -0.9], [2.6, 0.4]];
type Fase = 'keRak' | 'ambil' | 'keTepi' | 'duduk' | 'tungguRizky' | 'bisik' | 'tampakRiak' | 'bidik' | 'lempar' | 'luput' | 'tunggu' | 'goyang' | 'sambar' | 'palsu' | 'lepas' | 'adu' | 'bangkit' | 'cebur' | 'naikIkan' | 'adegan' | 'simpan' | 'taruh' | 'bangun' | 'pulang' | 'taruhPulang' | 'menjauh';
const DI_AIR = new Set<Fase>(['tungguRizky', 'bisik', 'tampakRiak', 'bidik', 'lempar', 'luput', 'tunggu', 'goyang', 'sambar', 'palsu', 'lepas', 'adu', 'bangkit', 'cebur', 'naikIkan']);
const jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = (u: number) => { const k = jepit(u); return k * k * (3 - 2 * k); }, acak = (a: number, b: number) => a + Math.random() * (b - a);

export const siMbah: Buat = (d, usai) => {
  const p = d.player, c = p.char, h = d.hud, S = DERMAGA.farel, H = DERMAGA.h, teman = d.temanMancing, riz = () => d.orang('Rizky') as (Orang & { laju?: number }) | undefined, aku = new Pemeran('Farel', c, null); let dia: Pemeran | null = null;
  const alat = new Pancing(d.scene, 0x3f7f5a), pelampung = alat.pelampung, ikan = ikanBesar(), bayang = bayanganBesar(), cincin = [0, 1, 2].map(() => riakBesar()); alat.tampak(false); ikan.visible = bayang.visible = false; for (const r of cincin) r.visible = false; d.scene.add(ikan, bayang, ...cincin);
  const rakku = d.scene.getObjectByName('joran Rizky'), RAK = new THREE.Vector3(RAK_JORAN.x, H + 0.78, RAK_JORAN.z), V = new THREE.Vector3(), W = new THREE.Vector3(), Qt = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  let fase: Fase = 'keRak', t = 0, sampai = 9, pegang = serah.joran, mood: Mood = 'biasa', moodT = 0, bicaraT = 0, tahan = 0, tenaga = 0, luput = 0, gagal = 0, sudahLepas = false, tampil = false, umur = 0, u = 0, cium = 0;
  let maju = 0, tegang = 0, melawan = false, ganti = 0, henti = 0, samping = 0, naik = 0, px = S.x, condong = 0, nomor = 0, cincinT = 0, arahIkan = 0, potong = '', jorankuDi: 'tangan' | 'lantai' | 'rizky' | 'farel' = 'tangan', pindahJ = 1, ikanDi: 'air' | 'dermaga' | 'keAir' | 'jinjing' = 'air', ikanT = 0, beres = false;
  const Q = new THREE.Vector3(S.x + 3, AIR, S.z), dari = new THREE.Vector3(), M = { x: S.x + RIAK[0][0], z: S.z + RIAK[0][1] }, ikanP = new THREE.Vector3(), ikanQ = new THREE.Quaternion(), jP = new THREE.Vector3(), jQ = new THREE.Quaternion();
  serah.joran = false; serah.dipakai = true;
  const pindah = (f: Fase, lama = 9) => { fase = f; t = 0; sampai = lama; }, rasa = (m: Mood, lama = 1.6) => { mood = m; moodT = lama; };
  /** Rizky bicara tanpa menghentikan permainan. */
  const kata = (teks: string) => { bicaraT = bacaan(teks) + 0.6; h.gumam('Rizky', teks, bicaraT); };
  const selesaiBicara = () => t > 1 && (bicaraT <= 0 || t > 14);
  let ditunjuk = false; const petunjuk = (ya: boolean) => { if (ya === ditunjuk) return; ditunjuk = ya; h.ajar(ya ? [layar.sentuh ? ['Jempol kiri', 'berhenti mancing'] : [`${T('maju')} ${T('kiri')} ${T('mundur')} ${T('kanan')}`, 'berhenti mancing']] : null); };
  const jalan = (di: P2, lalu: () => void) => { let k = 0; p.kendali = (dt) => {
    const dx = di.x - p.pos.x, dz = di.z - p.pos.z, l = Math.hypot(dx, dz), v = Math.min(1.7, 0.5 + l * 4); k += dt; if (l < 0.06 || k > 6) { p.kendali = null; p.pos.set(di.x, walkHeight(di.x, di.z), di.z); p.speed = 0; p.pose = 'diam'; p.sync(0); return lalu(); }
    p.pos.x += (dx / l) * Math.min(l, v * dt); p.pos.z += (dz / l) * Math.min(l, v * dt); p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 18); if (l > 0.12) p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 9); p.speed = v; p.pose = v > 0.6 ? 'jalan' : 'diam'; p.sync(dt);
  }; };
  const duduki = (ke: 0 | 1) => { p.kendali = (dt) => {
    umur += dt; u = jepit(u + (ke ? dt : -dt) / 0.9); const g = turunDuduk(u, umur); c.dudukan = g; p.pose = 'duduk'; p.speed = 0; p.yaw += wrap(HADAP_KALI - p.yaw) * Math.min(1, dt * 10);
    p.pos.set(S.x, H + g.pinggul.y - 0.43, S.z); c.root.position.set(S.x, H, S.z); c.root.rotation.set(0, p.yaw, 0); c.update(dt, 'duduk', 0);
  }; };
  const berdiri = () => { p.kendali = null; p.terpaku = false; c.dudukan = null; u = 0; p.pos.set(S.x, H, S.z); p.pose = 'diam'; };
  /** Berdiri di tepi dermaga sambil menahan jorannya. */
  const tegak = () => { berdiri(); c.sambungkan = true; px = S.x; p.kendali = (dt) => { p.pos.set(px, H, S.z); p.yaw += wrap(HADAP_KALI - p.yaw) * Math.min(1, dt * 10); p.speed = 0; p.pose = 'diam'; p.sync(dt); }; };
  /** Rizky dipegang kegiatan ini selama ia berdiri. */
  const pegangRizky = (ya: boolean) => { const r = riz(); if (!r) return; r.dipegang = ya; r.patuh = ya; if (!ya) { r.ke = undefined; r.laju = undefined; r.c.usaiEkspresi(); } };
  const pindahRiak = () => { nomor = (nomor + 1) % RIAK.length; };
  const lepas = (pesan?: string) => { rasa('sedih'); sfx.fail(); h.ukur(null); h.prompt(null); alat.lengkung(0); pindahRiak(); tahan = 0; if (pesan) h.toast(pesan, 2.4); if (!sudahLepas) { sudahLepas = true; kata('Yah, lepas! Tenang, dia masih di situ. Tuh, airnya goyang.'); } else gagal++; pindah('lepas'); };
  const berhenti = () => { petunjuk(false); h.prompt(null); h.ukur(null); alat.lengkung(0); teman.tengok = false; tampil = false; pindah('bangun', 0.95); duduki(0); };
  const adu = () => { rasa('kaget', 0.8); sfx.splash(); alat.denyut = 1; teman.tengok = true; dari.copy(Q); maju = 0.08; tegang = henti = 0; melawan = true; ganti = 0.8; };

  if (pegang) { pindah('keTepi'); jalan(S, () => { pindah('duduk', 1); duduki(1); }); } else { pindah('keRak'); jalan(DERMAGA.ambil, () => pindah('ambil', 0.8)); }

  /** Membawa jorannya di darat. */
  const siap = (dt: number) => {
    const diRak = (fase === 'ambil' && t < 0.6) || ((fase === 'taruh' || fase === 'taruhPulang') && t < 0.55); aku.mood = mood; aku.lihat = diRak ? 'tujuan' : null; aku.raihKe = diRak ? 1 : 0; aku.tuju = (v) => v.copy(RAK); aku.tujuKiri = null; aku.update(dt, -1, (_, v) => v.copy(RAK), true, RAK, true); alat.tampak(pegang, false);
    if (!pegang) return; if (diRak) { c.genggam('R'); c.telapakTangan('R', alat.joran.position); alat.joran.rotation.set(0.1, p.yaw, 0, 'YXZ'); } else pikulFarel(alat.joran, c, p.yaw);
  };
  /** Bayangannya berenang ke tempat riaknya, dan lingkaran besar mekar di atasnya. */
  const airnya = (dt: number) => {
    const [jx, jz] = RIAK[nomor], kejar = fase === 'tunggu' || fase === 'goyang' || fase === 'sambar', kail = fase === 'palsu' || fase === 'adu' || fase === 'bangkit' || fase === 'cebur', gx = kail || kejar ? pelampung.position.x + (kejar ? 0.5 : 0.25) : S.x + jx + Math.sin(umur * 0.7) * 0.32, gz = kail || kejar ? pelampung.position.z : S.z + jz + Math.cos(umur * 0.7) * 0.32;
    const dx = gx - M.x, dz = gz - M.z, l = Math.hypot(dx, dz), v = Math.min(kail ? 9 : fase === 'lepas' ? 2.2 : 0.9, l * 3); if (l > 0.01) { M.x += (dx / l) * v * dt; M.z += (dz / l) * v * dt; } const mau = kejar || kail ? -Math.PI / 2 + (kail ? Math.sin(umur * 4) * 0.5 : 0) : Math.atan2(dx, dz); arahIkan += wrap(mau - arahIkan) * Math.min(1, dt * (kail ? 6 : 2.4));
    bayang.visible = tampil && ikanDi === 'air'; bayang.position.set(M.x, AIR + 0.012, M.z); bayang.rotation.set(0, arahIkan + Math.sin(umur * (v > 1 ? 9 : 3)) * 0.12, 0); bayang.scale.setScalar(0.95);
    if ((cincinT -= dt) <= 0 && tampil && ikanDi === 'air') { cincinT = kail ? 0.45 : 1.15; const r = cincin.find((q) => !q.visible); if (r) { r.visible = true; r.userData.t = 0; r.position.set(M.x, AIR + 0.03, M.z); } }
    for (const r of cincin) if (r.visible) { const k = ((r.userData.t as number) += dt / 1.9); r.scale.setScalar(0.25 + k * 1.05); (r.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - k); if (k >= 1) r.visible = false; }
  };
  const keAir = () => { ikanDi = 'keAir'; ikanT = 0; ikanP.copy(ikan.position); ikanQ.copy(ikan.quaternion); };
  const pasang = (a: AksiSiMbah) => {
    if (a === 'keAir') { if (ikanDi === 'dermaga') keAir(); } else if (a === 'jinjing') { ikanDi = 'jinjing'; ikanT = 0; ikanP.copy(ikan.position); ikanQ.copy(ikan.quaternion); }
    else if (a === 'joranRizky') { teman.angkat(); joranDia.visible = true; diaU = 0; jP2.copy(teman.letakJoran.position); jQ2.copy(teman.letakJoran.quaternion); } else if (a === 'jorankuDiRizky' || a === 'jorankuDiFarel') { jorankuDi = a === 'jorankuDiRizky' ? 'rizky' : 'farel'; pindahJ = 0; jP.copy(alat.joran.position); jQ.copy(alat.joran.quaternion); }
  };
  const joranDia = new THREE.Mesh(alat.joran.geometry, alat.joran.material); joranDia.visible = false; joranDia.castShadow = true; d.scene.add(joranDia); let diaU = 1; const jP2 = new THREE.Vector3(), jQ2 = new THREE.Quaternion();
  /** Benda di tangan selama cutscene, sesudah semua badan digerakkan. */
  const benda = (dt: number) => {
    const j = alat.joran, r = riz(); pindahJ = Math.min(1, pindahJ + dt / 0.4); ikanT += dt; if (fase !== 'adegan' && fase !== 'simpan' && fase !== 'taruh') return;
    if (fase === 'adegan') {
      alat.tampak(true, false); alat.lengkung(0);
      if (jorankuDi === 'lantai') alat.taruh(DARATAN.joranku.x, DARATAN.joranku.z); else if (jorankuDi === 'rizky' && r) { if (joranDia.visible) tongkat(j, r.c, 'R', 0.55, 0.02); else { r.c.genggam('R'); r.c.telapakTangan('R', j.position); j.rotation.set(0.12, r.c.root.rotation.y, 0.3, 'YXZ'); } } else if (jorankuDi === 'farel') { c.genggam('R'); c.telapakTangan('R', j.position); j.rotation.set(0.14, c.root.rotation.y, 0.18, 'YXZ'); }
      if (pindahJ < 1) { const k = halus(pindahJ); j.position.lerpVectors(jP, V.copy(j.position), k); j.quaternion.slerpQuaternions(jQ, Qt.copy(j.quaternion), k); }
      if (joranDia.visible && r) { diaU = Math.min(1, diaU + dt / 0.4); tongkat(joranDia, r.c, 'L', 0.55, 0); if (diaU < 1) { const k = halus(diaU); joranDia.position.lerpVectors(jP2, V.copy(joranDia.position), k); joranDia.quaternion.slerpQuaternions(jQ2, Qt.copy(joranDia.quaternion), k); } }
    }
    if (ikanDi === 'dermaga') { // sesekali menggelepar
      const g = Math.max(0, Math.sin(umur * 1.9)) ** 6, k = Math.sin(umur * 24) * g; ikan.position.set(DARATAN.ikan.x, H + 0.1 + Math.abs(k) * 0.05, DARATAN.ikan.z); ikan.rotation.set(0, 0.35 + k * 0.12, Math.PI / 2 + k * 0.12, 'YXZ');
    } else if (ikanDi === 'keAir') { // didorong ke tepi, masuk ke air, lalu berenang menjauh
      const a = halus(ikanT / 0.95), b = jepit((ikanT - 0.95) / 0.4), e = jepit((ikanT - 1.35) / 1.9); ikan.position.set(ikanP.x + a * 0.8 + b * 0.35 + e * 3.4, H + 0.1 - b * b * (H - AIR + 0.22) - e * 0.4, ikanP.z + Math.sin(e * 7) * 0.12 * (1 - e)); Qt.setFromEuler(E.set(b * (1 - e) * 0.4, Math.PI / 2, 0, 'YXZ')); ikan.quaternion.slerpQuaternions(ikanQ, Qt, halus(a * 0.35 + b * 0.65)); if (b > 0) ikan.rotation.y += Math.sin(ikanT * 12) * 0.12;
      if (ikanT >= 1.2 && ikanT - dt < 1.2) { sfx.splash(); const q = cincin[0]; q.visible = true; q.userData.t = 0; q.position.set(ikanP.x + 1.1, AIR + 0.03, ikanP.z); } ikan.visible = e < 0.75;
    } else if (ikanDi === 'jinjing') { peluk(ikan, c, umur); const k = halus(ikanT / 0.4); if (k < 1) { ikan.position.lerpVectors(ikanP, V.copy(ikan.position), k); ikan.quaternion.slerpQuaternions(ikanQ, Qt.copy(ikan.quaternion), k); } }
  };
  serah.akhir = benda;
  /** Ikannya sudah di dermaga: sisanya cutscene, lalu pilihannya. */
  const adegan = () => {
    p.kendali = null; p.terpaku = false; p.pos.set(px, H, S.z); c.root.rotation.set(0, p.yaw, 0); p.sync(0); pindah('adegan'); jorankuDi = 'lantai'; pindahJ = 0; jP.copy(alat.joran.position); jQ.copy(alat.joran.quaternion); h.gumam(null); aku.main(null); dia?.main(null);
    d.lakon(siMbahDiDermaga(ikan.position, pasang), (jawab) => {
      beres = true; if (jawab === 'bawa') { pegangRizky(false); tandai(d.s, 'bawaSiMbah'); hapusTanda(d.s, 'joranTitip'); if (teman.tergeletak) teman.angkat(); return usai('bawa'); }
      if (ikanDi === 'dermaga') ikan.visible = false; else if (ikanT < 1.4) ikanT = 1.4; teman.berdiri = false; pegangRizky(false); pegang = true; pindah('simpan'); jalan(DERMAGA.ambil, () => pindah('taruh', 0.8));
    }, OPSI_SIMBAH);
  };
  const E = new THREE.Euler();
  return {
    bebas: false,
    update(dt) {
      umur += dt; if ((moodT -= dt) < 0) mood = 'biasa'; if (bicaraT > 0) { bicaraT -= dt; const s = suaraDialog.sisa(); if (s !== null) bicaraT = Math.min(Math.max(bicaraT, 0.05), s + 0.35); } teman.bicara = bicaraT > 0.3; if (fase === 'adegan') return;
      t += dt; const { input } = d, tekan = input.held('interaksi'), baru = input.hit('interaksi'), r = riz();
      switch (fase) {
        case 'ambil': case 'taruh': case 'taruhPulang':
          h.prompt(null); p.terpaku = true; p.yaw += wrap(Math.atan2(RAK.x - p.pos.x, RAK.z - p.pos.z) - p.yaw) * Math.min(1, dt * 10);
          if (fase === 'ambil') { if (t > 0.5 && !pegang) { pegang = true; if (rakku) rakku.visible = false; mainkan('klik', { vol: 0.35 }); } if (t > sampai) { p.terpaku = false; pindah('keTepi'); jalan(S, () => { pindah('duduk', 1); duduki(1); }); } return; }
          if (t > 0.45 && pegang) { pegang = false; if (rakku) rakku.visible = true; mainkan('klik', { vol: 0.35 }); if (fase === 'taruh') { hapusTanda(d.s, 'joranTitip'); tandai(d.s, 'joranRizky'); h.toast('Joran dari Rizky disimpan di rak dermaga. Ikan besar lebih suka joran ini.', 5); } }
          if (t > sampai) { p.terpaku = false; if (fase === 'taruh') return usai('lepas'); pindah('menjauh'); jalan({ x: 61, z: -24.4 }, () => d.batal()); } return;
        case 'bangun': if (t > sampai) { berdiri(); pindah('pulang'); jalan(DERMAGA.ambil, () => pindah('taruhPulang', 0.8)); } return;
        case 'duduk': if (t > sampai) pindah('tungguRizky'); return;
        case 'tungguRizky': Q.set(S.x + 1.4, AIR, S.z); if ((teman.siap && t > 0.3) || t > 16) { if (sudahLepas || d.s.pilih['mancingRizky.tahu']) { tampil = true; pindah('tampakRiak', 1.6); } else { teman.tengok = true; kata('Sst. Yang besar itu namanya Si Mbah. Udah tiga tahun nggak ada yang bisa nangkap.'); pindah('bisik'); } } return;
        case 'bisik': if (t > 1.2) tampil = true; if (selesaiBicara()) { d.s.pilih['mancingRizky.tahu'] = 'ya'; teman.tengok = false; pindah('tampakRiak', 2); } return;
        case 'tampakRiak': if (t > sampai) { tahan = 0; pindah('bidik'); petunjuk(true); } return;
        case 'bidik': {
          const q = input.axis(); if (Math.hypot(q.x, q.y) > 0.4) return berhenti();
          if (tekan && (tahan || baru)) { tahan += dt; const k = (tahan * 0.6) % 2; tenaga = k > 1 ? 2 - k : k; } else if (tahan) { tahan = 0; h.ukur(null); Q.set(S.x + DEKAT + tenaga * (JAUH - DEKAT), AIR, S.z + (M.z - S.z) * jepit((tenaga * (JAUH - DEKAT) + DEKAT) / Math.max(1, M.x - S.x), 0, 1.15)); dari.copy(pelampung.position); mainkan('plung', { vol: 0.25, laju: 1.5 }); return pindah('lempar', 0.55 + tenaga * 0.35); }
          h.prompt(tahan ? 'Lepas untuk melempar' : 'Tahan untuk melempar ke riaknya'); h.ukur(tahan ? tenaga : null, '', true); return;
        }
        case 'lempar': { h.prompt(null); const k = Math.min(1, t / sampai); pelampung.position.lerpVectors(dari, Q, k); pelampung.position.y += Math.sin(k * Math.PI) * (0.8 + tenaga); if (k < 1) return; alat.denyut = 1; mainkan('plung', { vol: 0.6 });
          const beda = Q.x - M.x; if (Math.abs(beda) > KENA + LONGGAR * luput) { luput++; h.toast(beda > 0 ? 'Kejauhan. Riaknya lebih dekat' : 'Kurang jauh. Riaknya lebih ke tengah', 2.4); return pindah('luput', 1.3); }
          luput = 0; cium = 1; return pindah('tunggu', acak(1.6, 2.6)); }
        case 'luput': pelampung.position.y = AIR + Math.sin(t * 2.2) * 0.012; if (t > sampai) { tahan = 0; pindah('bidik'); } return;
        case 'tunggu': case 'goyang': {
          h.prompt('Tarik pancing'); const g = fase === 'goyang'; pelampung.position.set(Q.x, AIR + Math.sin(t * 2.2) * 0.012 + (g ? Math.sin(t * 26) * 0.05 : 0), Q.z); if (baru && t > 0.15) { h.toast(g ? 'Kecepetan! Dia baru nyium umpan' : 'Belum disambar. Lempar lagi', 2.4); rasa('sedih'); tahan = 0; return pindah('bidik'); }
          if (t < sampai) return; if (g) return pindah('tunggu', acak(0.5, 1.2)); if (cium) { cium--; alat.denyut = 1; mainkan('plung', { vol: 0.35, laju: 1.2 }); return pindah('goyang', 0.8); } alat.denyut = 1; sfx.splash(); return pindah('sambar', 2.1); }
        case 'sambar': h.prompt('TARIK!'); pelampung.position.set(Q.x, AIR - 0.3, Q.z); if (baru) { petunjuk(false); adu(); if (!sudahLepas) return pindah('palsu', 1.5); kata('Tarik, Rel! Tarik! Jangan dilepas!'); return pindah('adu'); } if (t > sampai) { petunjuk(false); lepas(sudahLepas ? 'Yah, telat. Umpannya dimakan' : undefined); } return;
        case 'palsu': h.prompt('Tahan untuk menarik'); h.ukur(0.1 + t * 0.06, 'Berat banget!'); pelampung.position.set(dari.x - t * 0.15, AIR - 0.24 + Math.sin(t * 17) * 0.02, dari.z + Math.sin(t * 5.3) * 0.5); if (t > sampai) { sfx.splash(); lepas(); } return;
        case 'lepas': h.prompt(null); if (t > 2.2 && selesaiBicara()) { teman.tengok = false; tahan = 0; pindah('bidik'); petunjuk(true); } return;
        case 'adu': case 'bangkit': {
          const babak = Math.min(3, Math.floor(maju * 3 + 1e-6) + 1), berat = [1, 1.15, 1.3][babak - 1] * Math.max(0.55, 1 - gagal * 0.12); if ((ganti -= dt) <= 0) { melawan = !melawan; ganti = melawan ? acak(0.8, 1.25 + babak * 0.15) : acak(1.2, 2.2); if (melawan) { alat.denyut = 1; mainkan('plung', { vol: 0.55, laju: 0.75 }); } }
          if (fase === 'adu') { const lalu = maju; maju = Math.max(babak === 3 ? 0.67 : 0.03, maju + dt * (tekan ? (melawan ? 0.015 : 0.125 / berat) : -0.02)); tegang = jepit(tegang + dt * (tekan && melawan ? 0.8 * berat : -1.3)); henti = tekan ? 0 : henti + dt;
            if (lalu < 2 / 3 && maju >= 2 / 3) { rasa('kaget'); sfx.splash(); teman.berdiri = true; pindah('bangkit', 0.95); duduki(0); return; } }
          samping += ((melawan ? Math.sin(t * 4.3) * 0.9 : 0) - samping) * Math.min(1, dt * 4); const k = jepit(maju); pelampung.position.set(dari.x + (S.x + 0.85 - dari.x) * k, AIR - 0.16 - (melawan ? 0.1 : 0) + Math.sin(t * 17) * 0.02, dari.z + (S.z - dari.z) * k + samping * (1 - k * 0.6));
          h.prompt(fase === 'bangkit' ? null : melawan ? 'Melawan! Lepas dulu' : 'Tahan untuk menarik'); h.ukur(k, tegang > 0.55 ? 'Senarnya mau putus!' : melawan ? 'Si Mbah melawan' : ['Si Mbah mulai kesal', 'Si Mbah mulai capek', 'Sedikit lagi!'][babak - 1]);
          if (fase === 'bangkit') { if (t > sampai) { tegak(); if (r) { pegangRizky(true); r.ke = { x: 64.42, z: -24.5 }; r.laju = 1.5; } dia = r ? new Pemeran('Rizky', r.c, r) : null; pindah('adu'); } return; }
          if (tegang >= 1) { if (babak < 3) return lepas('Senarnya kepeleset, dia lepas lagi!'); maju = Math.max(0.67, maju - 0.08); tegang = 0.4; h.toast('Hampir putus! Pelan-pelan', 1.8); }
          if (henti > 12 && babak < 3) return lepas('Yah, dia lepas lagi');
          if (maju >= 0.94) { h.prompt(null); h.ukur(null); sfx.splash(); rasa('kaget', 3); if (r) r.ke = undefined; pindah('cebur', 3.2); } return;
        }
        case 'cebur': {
          h.prompt(null); if (t - dt < 0.35 && t >= 0.35) kata('Awas, Rel! Kupegangin bajumu!'); const a = halus(t / 0.6), b = halus((t - 2.3) / 0.75); px = S.x + 0.08 * a - 0.78 * b; condong = 0.44 * a * (1 - b) - 0.16 * b * (1 - halus((t - 2.8) / 0.4)) + (a >= 1 && b <= 0 ? Math.sin(t * 9) * 0.035 : 0);
          pelampung.position.set(S.x + 0.95 + Math.sin(t * 7) * 0.12, AIR - 0.18, S.z + Math.sin(t * 5) * 0.25); if (Math.floor(t * 2.4) !== Math.floor((t - dt) * 2.4) && t < 2.4) { alat.denyut = 1; mainkan('plung', { vol: 0.6, laju: 0.7 }); }
          if (r) { const gx = px - 0.68, gz = S.z + 0.16, l = Math.hypot(gx - r.x, gz - r.z), k = Math.min(l, dt * 3.6); if (l > 0.01) { r.x += ((gx - r.x) / l) * k; r.z += ((gz - r.z) / l) * k; } r.yaw = l > 0.5 ? Math.atan2(gx - r.x, gz - r.z) : HADAP_KALI - 0.12; (r as { gerak?: unknown }).gerak = l > 0.08 ? { pose: 'jalan', laju: 2.6 } : undefined; }
          if (t < sampai) return; sfx.splash(); sfx.win(); rasa('kaget', 4); ikan.visible = true; ikanDi = 'dermaga'; dari.copy(pelampung.position); return pindah('naikIkan', 2);
        }
        case 'naikIkan': condong *= Math.exp(-dt * 8); if (r) (r as { gerak?: unknown }).gerak = undefined; if (t > sampai) adegan(); return;
      }
    },
    akhir(dt) {
      if (fase === 'adegan') return airnya(dt); if (!DI_AIR.has(fase)) { airnya(dt); return siap(dt); }
      const r = riz(), tarik = fase === 'adu' || fase === 'palsu' || fase === 'bangkit' || fase === 'cebur', kuat = tarik ? (d.input.held('interaksi') || fase === 'cebur' ? 1 : 0.35) : 0, jatuh = fase === 'naikIkan' ? halus((t - 1) / 0.45) : 0;
      const mau = fase === 'bidik' ? (tahan ? 0.35 + tenaga * 0.6 : 0.1) : fase === 'lempar' ? -0.12 : tarik ? 0.2 + kuat * 0.22 + Math.sin(t * 13) * 0.02 : fase === 'naikIkan' ? 0.95 : fase === 'sambar' ? -0.06 : fase === 'bisik' || fase === 'tungguRizky' ? 0.12 : 0; naik += (mau - naik) * Math.min(1, dt * (fase === 'lempar' ? 16 : 9));
      const diAir = fase === 'lempar' || fase === 'luput' || fase === 'tunggu' || fase === 'goyang' || fase === 'sambar' || tarik;
      if (!diAir) { c.telapakTangan('R', V); V.x += 1.45 - naik * 0.9; V.y += 1.1 + naik * 0.5; if (fase === 'lepas' && t < 0.5) pelampung.position.lerp(V, Math.min(1, dt * 6)); else pelampung.position.lerp(V, Math.min(1, dt * 12)); if (!alat.pelampung.visible || pelampung.position.distanceToSquared(V) > 36) pelampung.position.copy(V); }
      aku.mood = mood; aku.lihat = fase === 'bisik' ? 'Rizky' : fase === 'naikIkan' ? 'ikan' : fase === 'tampakRiak' || fase === 'bidik' || fase === 'lepas' ? 'riak' : 'pelampung'; aku.raihKe = 0; aku.tujuKiri = null;
      const titik = (q: unknown, v: THREE.Vector3) => (q === 'Rizky' && r ? r.c.kepala(v) : q === 'Farel' ? c.kepala(v) : q === 'ikan' ? v.copy(ikan.position) : q === 'riak' ? v.set(M.x, AIR, M.z) : v.copy(pelampung.position)); aku.update(dt, -1, titik, true, pelampung.position, true);
      const geter = tarik && melawan ? Math.sin(t * 31) * 0.025 : 0, w = 1 - jatuh; c.lengan('R', (-0.75 - naik * 0.8 + geter) * w, 0.02, -0.75 * w, 0.3 * w); c.lengan('L', (-0.95 - naik * 0.8 + geter) * w, 0.02, -0.55 * w, 0.45 * w);
      if (condong) { c.root.quaternion.setFromAxisAngle(Z, -condong).multiply(Qt.setFromAxisAngle(ATAS, p.yaw)); c.root.position.set(px, H, S.z); c.root.updateMatrixWorld(true); }
      const lepasIkan = fase === 'naikIkan' && t > 0.9; alat.tampak(true, !lepasIkan); alat.lengkung(tarik ? 0.2 + kuat * 0.24 + (melawan ? 0.24 : 0) + tegang * 0.2 : fase === 'sambar' ? 0.24 : 0);
      if (fase === 'naikIkan') { // melayang dari air ke dermaga, lalu menggelepar
        const k = jepit(t / 0.95), A = DARATAN.ikan; if (k < 1) { ikan.position.set(dari.x + (A.x - dari.x) * k, AIR + (H + 0.1 - AIR) * k + Math.sin(k * Math.PI) * 1.05, dari.z + (A.z - dari.z) * k); ikan.rotation.set(-1.1 * (1 - k), -Math.PI / 2 + k * (Math.PI / 2 + 0.35) + Math.sin(t * 24) * 0.18, (k * Math.PI) / 2, 'YXZ'); pelampung.position.copy(ikan.position); pelampung.position.y += 0.35; }
        else { const e = t - 0.95, g = Math.exp(-e * 1.6), k2 = Math.sin(e * 21) * g; if (t - dt < 0.95) { sfx.guncang(0.8); } ikan.position.set(A.x, H + 0.1 + Math.abs(k2) * 0.16, A.z); ikan.rotation.set(0, 0.35 + k2 * 0.3, Math.PI / 2 + k2 * 0.35, 'YXZ'); }
      }
      alat.pegang(c, naik, tarik || fase === 'sambar' || fase === 'naikIkan' ? 0 : fase === 'bidik' ? 0.03 : diAir ? 0.35 : 0.05, dt);
      if (jatuh > 0) { const j = alat.joran; V.copy(j.position); Qt.copy(j.quaternion); alat.taruh(DARATAN.joranku.x, DARATAN.joranku.z); alat.joran.position.lerpVectors(V, W.copy(j.position), jatuh); alat.joran.quaternion.slerpQuaternions(Qt, j.quaternion.clone(), jatuh); }
      if (dia && r) { // Rizky berdiri: menyemangati, lalu menahan baju Farel dengan dua tangan
        const pegangBaju = fase === 'cebur' && t > 0.45 && t < 3; dia.mood = fase === 'cebur' ? 'kaget' : 'senang'; dia.lihat = fase === 'naikIkan' ? 'ikan' : pegangBaju ? 'Farel' : 'pelampung'; if (!r.ke && fase === 'adu' && !dia.klip) dia.main(Math.floor(umur / 2) % 2 ? 'jingkrak' : 'tunjuk'); if (fase === 'cebur' && dia.klip) dia.main(null);
        if (!r.ke && fase === 'adu') r.yaw = Math.atan2(pelampung.position.x - r.x, pelampung.position.z - r.z); const baju = (s: number) => (v: THREE.Vector3) => v.set(-0.12, 0.62, s * 0.09).applyAxisAngle(Z, -condong).add(W.set(px, H, S.z)); dia.raihKe = pegangBaju ? 1 : 0; dia.tuju = baju(-1); dia.tujuKiri = pegangBaju ? baju(1) : null;
        dia.update(dt, !teman.bicara ? -1 : suaraDialog.sisa() === null ? 0.6 : suaraDialog.keras(), titik, true, pelampung.position, !!r.ke || fase === 'cebur'); if (pegangBaju) { r.c.genggam('L'); r.c.genggam('R'); }
      }
      airnya(dt);
    },
    kamera(cam, lihat, dt) {
      const duduk = u > 0.5 || fase === 'duduk'; let k = Math.min(1, dt * 3), jenis = 'biasa'; if (fase === 'adegan') return false;
      if (fase === 'bisik') { jenis = 'depan'; V.set(S.x + 2.35, H + 0.62, S.z - 0.35 - t * 0.02); W.set(S.x - 0.1, H + 0.42, S.z + 0.85); }
      else if (fase === 'cebur' || fase === 'naikIkan') { jenis = 'samping'; V.set(S.x + 1.55, H + 0.85, S.z - 2.75); W.set(S.x - 0.25, H + 0.55, S.z + 0.15); }
      else if (fase === 'simpan' || fase === 'taruh') { jenis = 'rak'; V.set(60.9, H + 2.15, -22.6); W.set(63, H + 0.6, -25.6); }
      else if (duduk) { V.set(S.x - 2.35, H + 1.95, S.z - 1.55); W.set(S.x + 1.7, H + 0.1, S.z + 0.45); } else if (fase === 'adu') { V.set(S.x - 2.9, H + 1.75, S.z - 1.7); W.set(S.x + 0.9, H + 0.45, S.z + 0.35); } else { V.set(p.pos.x - 2.9, H + 2, p.pos.z - 2.3); W.set(p.pos.x + 0.5, H + 0.6, p.pos.z + 0.3); }
      if (jenis !== potong) { if (potong) k = 1; potong = jenis; } cam.position.lerp(V, k); lihat.lerp(W, k); return true;
    },
    tutup() {
      petunjuk(false); h.prompt(null); h.ukur(null); teman.tengok = teman.bicara = teman.berdiri = false; serah.akhir = null; serah.dipakai = false; const r = riz(); if (r) { (r as { gerak?: unknown }).gerak = undefined; pegangRizky(false); } dia = null;
      if (u > 0) berdiri(); else { p.kendali = null; p.terpaku = false; } c.dudukan = null; c.root.rotation.set(0, p.yaw, 0); c.usaiEkspresi(); alat.buang(); joranDia.removeFromParent(); ikan.removeFromParent(); bersihkan(bayang, ...cincin); if (!beres || fase === 'taruh') { p.sync(0); d.input.yaw = beres ? Math.atan2(-2.1, 3.1) : Math.atan2(-2.1, -2.5); d.luncur(); }
    },
  };
};
const ATAS = new THREE.Vector3(0, 1, 0);
