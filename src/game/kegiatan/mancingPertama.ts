import * as THREE from 'three';
import { wrap } from '../../actors/player';
import type { Mood } from '../../actors/wardrobe';
import { mainkan, sfx, suaraDialog } from '../../core/audio';
import { DERMAGA, walkHeight, type P2 } from '../../world/layout';
import { bayanganBesar, ikanBesar, riakBesar } from '../bendaSampingan';
import { turunDuduk } from '../mainan';
import { AIR, HADAP_KALI, Pancing } from '../mancing';
import { KUNCI_IKAN, TARIK, bagianMancing, tarikUlur, tarikanBaru } from '../mancingAturan';
import { Pemeran, bacaan } from '../pemeran';
import { muat, ukuranIkan } from '../tas';
import { LETAK } from '../tokoh';
import { bersihkan } from './benda';
import type { Buat, Kegiatan, Orang } from './jenis';
import { tangkap, tangkapan } from './tangkap';

// Mancing pertama bersama Rizky, tiga bagian: diajari, mencoba sendiri, lalu lomba. Di lomba ada ikan besar yang ditarik lama lalu lepas, dan Rizky yang menang.
const acak = (a: number, b: number) => a + Math.random() * (b - a), jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Jarak pelampung dari tepi dermaga: lemparan paling pelan dan paling kuat (m), dan selisih yang masih dekat dengan riaknya. */
const DEKAT = 1.5, JAUH = 5.6, KENA = 0.9;
/** Tempat riak kecilnya di tiap bagian: jarak dari tepi, dan geserannya ke samping. */
const RIAK: ([number, number] | null)[] = [null, [3.1, -0.35], [4, -0.2]], BESAR = [0.44, 0.56], /** Lama tombol ditahan untuk memasang cacing (detik). */ LILIT = [2, 1.2, 1.2];
const LILITKAN = 'Cacingnya dililit di kail. Pelan-pelan, nanti jarimu kecantol.', TAHAN = 'Tuh, goyang. Diam dulu. Dia baru nyium.', SEKARANG = 'Sekarang, Rel! Tarik!', KENDORIN = 'Kalau dia narik, kendorin. Kalau dia capek, gulung lagi.', TUNGGU = 'Kalau umpannya goyang, jangan langsung ditarik. Tunggu dulu.';
const OBROLAN: [string, string][] = [['Rizky', 'Eh, di kota ada kali juga?'], ['Farel', 'Ada. Tapi airnya item, nggak ada ikannya.'], ['Rizky', 'Terus mancingnya di mana?'], ['Farel', 'Di kolam. Bayar.'], ['Rizky', 'Mancing kok bayar?']];
const FIRASAT: [string, string][] = [['Rizky', 'Yang tadi itu... jangan-jangan dia.'], ['Farel', 'Dia siapa?'], ['Rizky', 'Kapan-kapan kuceritain.']];
type Fase = 'keRak' | 'ambil' | 'keTepi' | 'duduk' | 'pasang' | 'bidik' | 'lempar' | 'tunggu' | 'goyang' | 'sepi' | 'sambar' | 'adu' | 'dapat' | 'puncak' | 'lepas' | 'tawa' | 'kailRizky' | 'ikanRizky' | 'dilepas' | 'bangun' | 'pulang' | 'taruh' | 'tutup' | 'menjauh';
const DI_AIR = new Set<Fase>(['bidik', 'lempar', 'tunggu', 'goyang', 'sepi', 'sambar', 'adu', 'dapat', 'puncak', 'lepas', 'tawa', 'kailRizky', 'ikanRizky', 'dilepas']), BISA_UDAHAN = new Set<Fase>(['pasang', 'bidik', 'lempar', 'tunggu', 'goyang', 'sepi', 'sambar', 'adu']);

export const mancingPertama: Buat = (d, usai) => {
  const p = d.player, c = p.char, h = d.hud, S = DERMAGA.farel, H = DERMAGA.h, teman = d.temanMancing, riz = () => d.orang('Rizky') as (Orang & { laju?: number }) | undefined, rak = d.scene.getObjectByName('joran pinjaman'), aku = new Pemeran('Farel', c, null);
  const UMPAN = new THREE.Vector3(DERMAGA.umpan.x, H + 0.15, DERMAGA.umpan.z), KAIL = new THREE.Vector3(S.x + 0.27, H + 0.42, S.z - 0.04), RAK = new THREE.Vector3(DERMAGA.rak.x + 0.08, H + 0.78, DERMAGA.rak.z), V = new THREE.Vector3(), W = new THREE.Vector3(), Qt = new THREE.Quaternion();
  const alat = new Pancing(d.scene, 0x5a3b2c), pelampung = alat.pelampung, ikan = tangkapan('ikan', 1.6), kecil = tangkapan('ikan', 1.6), raksasa = ikanBesar(), bayang = bayanganBesar(), cincin = [0, 1, 2].map(() => riakBesar()); alat.tampak(false);
  kecil.scale.setScalar(0.32); for (const m of [ikan, kecil, raksasa, bayang, ...cincin]) { m.visible = false; d.scene.add(m); } const pekat = (bayang.material as THREE.MeshBasicMaterial).opacity;
  let fase: Fase = 'keRak', t = 0, sampai = 9, ke = bagianMancing(d.s), simpan: Kegiatan | null = null, pegang = false, stop = false, mood: Mood = 'biasa', moodT = 0, umur = 0, u = 0;
  const bidik = new THREE.Vector3(); let geser = 0, pr: Pemeran | null = null, lilit = 0, tahan = 0, tenaga = 0, cium = 0, coba = 0, telat = 0, kena = false, sudahObrol = false, sudahDiajar = false, sudahTahu = false, tarik = tarikanBaru(), kataAdu = 0, naik = 0, samping = 0, condong = 0, cincinT = 0, jelas = 0, arahIkan = Math.PI / 2, jatuhV = 0;
  const Q = new THREE.Vector3(S.x + 3, AIR, S.z), dari = new THREE.Vector3(), /** Letak ikan besarnya. */ M = { x: S.x + 8, z: S.z - 3.4 };
  const pindah = (f: Fase, lama = 9) => { fase = f; t = 0; sampai = lama; }, rasa = (m: Mood, lama = 1.6) => { mood = m; moodT = lama; };

  // ---------- obrolan: urut, tidak menghentikan permainan ----------
  let antre: [string, string][] = [], kini: [string, string] | null = null, kt = 0, lama = 0;
  const bilang = (...k: [string, string][]) => { antre.push(...k); }, sepi = () => !kini && !antre.length, diam = () => { antre = []; if (kini) { kini = null; h.gumam(null); suaraDialog.henti(); } };
  /** Memotong yang sedang diucapkan, untuk yang harus terdengar sekarang juga. */
  const seru = (siapa: string, teks: string) => { diam(); bilang([siapa, teks]); };
  const bicara = (dt: number) => {
    if (kini) { kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(kini[1])) + 1); if (kt < lama + 0.15) return; kini = null; h.gumam(null); }
    const k = antre.shift(); if (!k) return; kini = k; kt = 0; lama = bacaan(k[1]); h.gumam(k[0], k[1], 30);
  };
  void suaraDialog.siap([LILITKAN, TAHAN, SEKARANG, KENDORIN, ...OBROLAN.map(([, q]) => q), ...FIRASAT.map(([, q]) => q)]);

  // ---------- badan ----------
  const jalan = (di: P2, lalu: () => void) => { let k = 0; p.kendali = (dt) => {
    const dx = di.x - p.pos.x, dz = di.z - p.pos.z, l = Math.hypot(dx, dz), v = Math.min(1.7, 0.5 + l * 4); k += dt; if (l < 0.06 || k > 6) { p.kendali = null; p.pos.set(di.x, walkHeight(di.x, di.z), di.z); p.speed = 0; p.pose = 'diam'; p.sync(0); return lalu(); }
    p.pos.x += (dx / l) * Math.min(l, v * dt); p.pos.z += (dz / l) * Math.min(l, v * dt); p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 18); if (l > 0.12) p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 9); p.speed = v; p.pose = v > 0.6 ? 'jalan' : 'diam'; p.sync(dt);
  }; };
  const duduki = (naikKe: 0 | 1) => { p.kendali = (dt) => {
    u = jepit(u + (naikKe ? dt : -dt) / 0.9); const g = turunDuduk(u, umur); c.dudukan = g; p.pose = 'duduk'; p.speed = 0; p.yaw += wrap(HADAP_KALI - p.yaw) * Math.min(1, dt * 10);
    p.pos.set(S.x, H + g.pinggul.y - 0.43, S.z); c.root.position.set(S.x, H, S.z); c.root.rotation.set(0, p.yaw, 0); c.update(dt, 'duduk', 0);
  }; };
  const berdiri = () => { p.kendali = null; p.terpaku = false; c.dudukan = null; u = 0; p.pos.set(S.x, H, S.z); p.pose = 'diam'; };
  const rizkyBebas = (ya: boolean) => { const r = riz(); if (!r) return; r.dipegang = !ya; r.patuh = !ya; if (ya) { r.laju = undefined; if (pr) r.c.usaiEkspresi(); } };

  // ---------- alurnya ----------
  const pasang = () => { alat.tampak(true, false); alat.lengkung(0); h.ukur(null); lilit = 0; pindah('pasang'); if (!ke && !sudahDiajar) { sudahDiajar = true; bilang(['Rizky', LILITKAN]); } };
  const ulang = (pesan: string, umpanHabis: boolean) => { coba++; teman.goyang = false; rasa('sedih'); sfx.fail(); h.toast(pesan, 2.4); h.ukur(null); alat.lengkung(0); if (umpanHabis) return pasang(); tahan = 0; pindah('bidik'); };
  const beres = (berhenti: boolean) => { stop = berhenti; h.prompt(null); h.ukur(null); alat.tampak(true, false); alat.lengkung(0); teman.goyang = teman.tawa = false; pindah('bangun', 0.95); duduki(0); };
  const mulaiBagian = () => { coba = telat = 0; if (ke === 1) bilang(['Rizky', 'Sekarang sendiri, ya. Aku diam aja.']); if (ke === 2) { bilang(['Rizky', 'Lomba, yuk! Siapa duluan dapat, dia menang.']); teman.lemparUlang(); } pasang(); };
  /** Ikannya masuk plastik, lalu bagian berikutnya. */
  const kantongi = () => {
    ikan.visible = false; alat.taruh(S.x - 0.35, S.z + 0.5); const besar = BESAR[ke], isi = d.s.ikan.length % 5;
    simpan = tangkap(d, () => { simpan!.tutup(); simpan = null; ke = bagianMancing(d.s); mulaiBagian(); }, { jenis: 'ikan', di: ikan.position.clone(), besar, isi, kail: true, dapat: () => { if (muat(d.s, 'ikan')) d.s.ikan += ukuranIkan(besar); d.s.pilih[KUNCI_IKAN] = String(ke + 1); sfx.coin(); } });
  };
  jalan(DERMAGA.ambil, () => pindah('ambil', 0.8));

  /** Riak kecil tempat ikannya, lalu bayangan besar yang datang di lomba. */
  const airnya = (dt: number) => {
    const besar = ke === 2 && (fase === 'sepi' || fase === 'sambar' || fase === 'adu' || fase === 'puncak' || fase === 'lepas'), r0 = RIAK[ke], kecilnya = !besar && r0 && (fase === 'bidik' || fase === 'lempar' || fase === 'tunggu' || fase === 'goyang');
    if (besar) {
      const pergi = fase === 'puncak' ? t > 0.95 : fase === 'lepas', kail = fase === 'sambar' || fase === 'adu', gx = pergi ? S.x + 14 : fase === 'puncak' ? S.x + 1.9 : pelampung.position.x + (kail ? 0.35 : 0.1), gz = pergi ? S.z - 2 : pelampung.position.z, dx = gx - M.x, dz = gz - M.z, l = Math.hypot(dx, dz), v = Math.min(pergi ? 5 : kail || fase === 'puncak' ? 8 : 2.2, l * 3);
      if (l > 0.01) { M.x += (dx / l) * v * dt; M.z += (dz / l) * v * dt; } const mau = kail ? Math.PI / 2 + Math.sin(umur * 3.4) * 0.5 : l > 0.25 ? Math.atan2(dx, dz) : arahIkan; arahIkan += wrap(mau - arahIkan) * Math.min(1, dt * 3);
      bayang.rotation.set(0, arahIkan + Math.sin(umur * (v > 1 ? 9 : 3)) * 0.12, 0); bayang.position.set(M.x, AIR + 0.012, M.z);
    }
    // datang dan pergi sambil memudar, seperti dari air yang lebih dalam
    jelas += ((besar && !(fase === 'lepas' && M.x > S.x + 5) ? 1 : 0) - jelas) * Math.min(1, dt * 2.4); bayang.visible = jelas > 0.03; (bayang.material as THREE.MeshBasicMaterial).opacity = pekat * jelas;
    if ((cincinT -= dt) <= 0 && (besar || kecilnya)) { cincinT = besar ? 0.5 : 1; const q = cincin.find((r) => !r.visible); if (q) { q.visible = true; Object.assign(q.userData, { t: 0, s: besar ? 1.1 : 0.38 }); if (besar) q.position.set(M.x, AIR + 0.03, M.z); else q.position.set(S.x + r0![0], AIR + 0.03, S.z + r0![1]); } }
    for (const r of cincin) if (r.visible) { const k = ((r.userData.t as number) += dt / 1.8); r.scale.setScalar(0.08 + k * (r.userData.s as number)); (r.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - k); if (k >= 1) r.visible = false; }
  };
  const cipratan = (x: number, z: number, s = 0.9) => { sfx.splash(); const q = cincin.find((r) => !r.visible) ?? cincin[0]; q.visible = true; Object.assign(q.userData, { t: 0, s }); q.position.set(x, AIR + 0.03, z); };

  /** Tangan dan joran selama umpannya tidak di air. */
  const siap = (dt: number) => {
    const diRak = (fase === 'ambil' && t < 0.6) || (fase === 'taruh' && t < 0.55), mau = fase === 'pasang', cacing = mau && t < 0.95; aku.mood = mood; dia(dt);
    aku.lihat = diRak || mau ? 'tujuan' : kini?.[0] === 'Farel' || (fase === 'tutup' && t > 0.2) ? 'Rizky' : null; aku.raihKe = diRak ? 1 : 0; aku.tuju = (v) => v.copy(RAK);
    aku.tujuKiri = mau ? (v) => (cacing ? v.copy(UMPAN) : v.copy(KAIL).add(W.set(Math.cos(lilit * 9) * 0.018, Math.sin(lilit * 9) * 0.018, 0))) : null;
    aku.update(dt, mulut(), (q, v) => (q === 'Rizky' ? kepalaRizky(v) : v.copy(diRak ? RAK : cacing ? UMPAN : KAIL)), true, UMPAN, fase !== 'tutup'); alat.tampak(pegang, false); if (!pegang || diRak) { if (pegang) { c.genggam('R'); c.telapakTangan('R', alat.joran.position); alat.joran.rotation.set(0.1, p.yaw, 0, 'YXZ'); } return; }
    c.lengan('R', mau ? -0.6 : -0.35, 0.05, mau ? -0.9 : -1.3, 0.1); c.genggam('R'); c.telapakTangan('R', alat.joran.position); alat.joran.rotation.set(mau ? 0.75 : 0.16, p.yaw, 0, 'YXZ');
  };
  /** Rizky yang sudah berdiri: memandang kali, lalu menjawab Farel. */
  const dia = (dt: number) => {
    const r = riz(); if (!r?.dipegang) return; pr ??= new Pemeran('Rizky', r.c, r); if (!r.ke) r.yaw += wrap((kini?.[0] === 'Rizky' && kini[1] !== FIRASAT[0][1] ? Math.atan2(p.pos.x - r.x, p.pos.z - r.z) : HADAP_KALI) - r.yaw) * Math.min(1, dt * 4);
    pr.mood = 'biasa'; pr.lihat = kini && kini[1] !== FIRASAT[0][1] ? 'Farel' : 'kali'; pr.update(dt, kini?.[0] !== 'Rizky' ? -1 : suaraDialog.sisa() === null ? 0.5 + 0.5 * Math.sin(umur * 17) * Math.sin(umur * 5.3) : suaraDialog.keras(), (q, v) => (q === 'Farel' ? c.kepala(v) : v.set(S.x + 6, AIR, S.z)), true, UMPAN, !!r.ke);
  };
  const mulut = () => (kini?.[0] !== 'Farel' ? (aku.klip === 'tertawa' ? 0.45 + 0.4 * Math.sin(umur * 15) : -1) : suaraDialog.sisa() === null ? 0.5 + 0.5 * Math.sin(umur * 17) * Math.sin(umur * 5.3) : suaraDialog.keras());
  const kepalaRizky = (v: THREE.Vector3) => { const r = riz(); return r ? r.c.kepala(v) : v.set(DERMAGA.rizky.x, H + 0.6, DERMAGA.rizky.z); };

  return {
    bebas: false, get berhenti() { return !simpan && !stop && BISA_UDAHAN.has(fase) ? () => { diam(); beres(true); } : null; },
    update(dt) {
      umur += dt; if ((moodT -= dt) < 0) mood = 'biasa'; bicara(dt); const rz = riz(); if (rz && teman.siap) rz.patuh = true; /* menengoknya diatur dari sini */ teman.bicara = kini?.[0] === 'Rizky'; teman.tengok = !!kini || !!simpan || ((fase === 'adu' || fase === 'sambar' || fase === 'dapat') && !teman.goyang) || fase === 'puncak' || fase === 'lepas' || fase === 'tawa';
      if (simpan) return simpan.update(dt);
      t += dt; const { input } = d, tekan = input.held('interaksi'), baru = input.hit('interaksi'), ombak = AIR + Math.sin(umur * 2.2) * 0.012;
      switch (fase) {
        case 'ambil': case 'taruh':
          h.prompt(null); p.terpaku = true; p.yaw += wrap(Math.atan2(RAK.x - p.pos.x, RAK.z - p.pos.z) - p.yaw) * Math.min(1, dt * 10);
          if (fase === 'ambil') { if (t > 0.5 && !pegang) { pegang = true; if (rak) rak.visible = false; mainkan('klik', { vol: 0.35 }); } if (t > sampai) { p.terpaku = false; pindah('keTepi'); jalan(S, () => { pindah('duduk', 1); duduki(1); }); } return; }
          if (t > 0.45 && pegang) { pegang = false; if (rak) rak.visible = true; mainkan('klik', { vol: 0.35 }); } rizkyBangun(); if (t < sampai) return; if (!stop) return pindah('tutup'); p.terpaku = false; pindah('menjauh'); return jalan({ x: 61, z: -24.4 }, () => d.batal());
        case 'tutup': { const r = riz(); rizkyBangun(); p.speed = 0; if (r) p.yaw += wrap(Math.atan2(r.x - p.pos.x, r.z - p.pos.z) - p.yaw) * Math.min(1, dt * 7); if (sepi() && t > 0.5 && (!r?.ke || t > 5)) usai(); return; }
        case 'duduk': if (t > sampai) mulaiBagian(); return;
        case 'bangun': if (t < sampai) return; berdiri(); pindah('pulang'); return jalan(DERMAGA.ambil, () => pindah('taruh', 0.75));
        case 'pulang': rizkyBangun(); return;
        case 'pasang': // cacingnya diambil dari kaleng, lalu dililitkan selama tombolnya ditahan
          if (t < 0.95) return h.prompt(null); if (tekan) lilit += dt; h.prompt('Tahan untuk memasang cacing'); h.ukur(lilit / LILIT[ke], 'Pasang cacing', 'kail'); if (lilit < LILIT[ke]) return; h.ukur(null); h.prompt(null); mainkan('klik', { vol: 0.3 }); tahan = 0; pindah('bidik');
          if (ke && !sudahTahu) { sudahTahu = true; h.toast('Lempar ke riak kecil itu. Di situ ikannya', 3.4); } return;
        case 'bidik': { // tombol ditahan: tenaganya naik turun, dilepas: dilempar
          if (tekan && (tahan || baru || t > 0.6)) { tahan += dt; const k = (tahan * 0.7) % 2; tenaga = k > 1 ? 2 - k : k; } else if (tahan) {
            tahan = 0; h.ukur(null); const x = DEKAT + tenaga * (JAUH - DEKAT), r = RIAK[ke]; Q.set(S.x + x, AIR, S.z + (r ? r[1] * jepit(x / r[0], 0, 1.15) : -0.15)); kena = !r || Math.abs(x - r[0]) < KENA; dari.copy(pelampung.position); mainkan('plung', { vol: 0.25, laju: 1.5 }); return pindah('lempar', 0.55 + tenaga * 0.35);
          }
          h.prompt(tahan ? 'Lepas untuk melempar' : 'Tahan untuk melempar'); h.ukur(tahan ? tenaga : null, '', true); return;
        }
        case 'lempar': { h.prompt(null); const k = Math.min(1, t / sampai); pelampung.position.lerpVectors(dari, Q, k); pelampung.position.y += Math.sin(k * Math.PI) * (0.8 + tenaga); if (k < 1) return; alat.denyut = 1; mainkan('plung', { vol: 0.6 });
          cium = ke === 2 ? 1 : 2; if (ke === 1 && !sudahObrol) { sudahObrol = true; bilang(...OBROLAN); } if (!kena) h.toast('Agak jauh dari riaknya. Ditunggu aja dulu', 2.4); return pindah('tunggu', (ke === 2 ? 5.5 : acak(2.8, 3.8)) + (kena ? 0 : 3)); }
        case 'tunggu': case 'goyang': {
          const g = fase === 'goyang'; h.prompt('Tarik pancing'); pelampung.position.set(Q.x, ombak + (g ? Math.sin(t * 26) * 0.045 : 0), Q.z);
          if (baru && t > 0.15) { if (coba % 2 === 0) seru('Rizky', TUNGGU); return ulang(g ? 'Kecepetan! Ikannya baru nyium umpan' : 'Belum ada ikannya. Lempar lagi', false); }
          if (!g && ke !== 2 && !sepi()) t = Math.min(t, sampai - 0.7); // ikannya menunggu obrolannya selesai
          if (ke === 2 && !g && cium) { const w = t - 1.8, lama0 = teman.goyang; teman.goyang = w > 0 && w < 1.4; if (teman.goyang && !lama0) mainkan('plung', { vol: 0.3, laju: 1.3 }); } // kail Rizky yang digoda lebih dulu
          if (t < sampai) return; if (g && ke === 2 && jelas < 0.1) { M.x = Q.x + 3.6; M.z = Q.z - 2.4; } if (g) return pindah(ke === 2 ? 'sepi' : 'tunggu', ke === 2 ? 3.6 : cium ? acak(1.4, 2.4) : acak(0.7, 1.4));
          if (cium) { cium--; alat.denyut = 1; mainkan('plung', { vol: 0.25, laju: 1.4 }); if (!ke && cium) seru('Rizky', TAHAN); return pindah('goyang', !ke && cium ? 2.4 : acak(0.7, 1.1)); }
          alat.denyut = 1; sfx.splash(); if (!ke) seru('Rizky', SEKARANG); return pindah('sambar', ke ? 2.2 + telat * 0.6 : 4 + telat);
        }
        case 'sepi': // airnya tenang, lalu ada yang besar lewat di bawah pelampung
          h.prompt(null); if (t - dt < 0.6 && t >= 0.6) seru('Rizky', 'Rel... kok tiba-tiba sepi, ya?'); pelampung.position.set(Q.x, ombak + (t > 2.2 ? Math.sin(t * 5) * 0.03 : 0), Q.z);
          if (t < sampai || !sepi()) return; alat.denyut = 1; cipratan(Q.x, Q.z, 1.3); return pindah('sambar', 3 + telat);
        case 'sambar': h.prompt('TARIK!'); pelampung.position.set(Q.x, AIR - 0.3, Q.z);
          if (baru) { rasa('kaget', 0.9); sfx.splash(); alat.denyut = 1; tarik = tarikanBaru(); kataAdu = 0; dari.copy(Q); if (!ke) seru('Rizky', KENDORIN); return pindah('adu'); }
          if (t > sampai) { telat++; ulang('Yah, umpannya dimakan, ikannya pergi', true); } return;
        case 'adu': {
          const besar = ke === 2, jadi = tarikUlur(tarik, TARIK[ke], dt, tekan, acak), k = jepit(tarik.maju), { melawan } = tarik; if (jadi === 'balik') { alat.denyut = 1; mainkan('plung', { vol: 0.5, laju: besar ? 0.7 : 0.9 }); }
          if (jadi === 'lari') { rasa('kaget', 1.8); sfx.splash(); h.toast('Dia lari ke tengah!', 2); } if (jadi === 'sentak') { rasa('kaget', 0.8); sfx.fail(); h.toast(besar ? 'Hampir putus! Kendorin dulu' : 'Kendorin dulu, baru gulung lagi', 1.8); }
          if (besar && !kataAdu && t > 1.6) { kataAdu = 1; rasa('kaget', 2.4); bilang(['Farel', 'Berat banget! Ini ikan apa kebo?']); } if (besar && kataAdu === 1 && t > 8 && sepi()) { kataAdu = 2; bilang(['Rizky', 'Tarik, Rel! Tarik! Jangan dilepas!']); }
          samping += ((melawan ? Math.sin(t * (besar ? 3.6 : 5.3)) * (besar ? 1 : 0.7) : 0) - samping) * Math.min(1, dt * 4); const x0 = Math.max(dari.x, S.x + (besar ? 3.8 : 2)); pelampung.position.set(x0 + (S.x + (besar ? 1.5 : 0.75) - x0) * k - (x0 - dari.x) * jepit(1 - t), AIR - 0.12 - (melawan ? 0.12 : 0) + Math.sin(t * 17) * 0.02, dari.z + (S.z - dari.z) * k + samping * (1 - k * 0.6));
          h.prompt(tarik.lari || melawan ? 'Melawan! Lepas dulu' : 'Tahan untuk menarik'); h.ukur(k, tarik.tegang > 0.55 ? 'Senarnya mau putus!' : tarik.lari ? 'Dia lari ke tengah!' : melawan ? (besar && t > 1.6 ? 'Besar banget!' : 'Ikannya melawan') : besar && k > 0.8 ? 'Sedikit lagi!' : 'Ikannya mulai capek', 'kail'); if (jadi !== 'dapat') return;
          h.prompt(null); h.ukur(null); dari.copy(pelampung.position); if (besar) { rasa('kaget', 5); return pindah('puncak', 1.25); } sfx.splash(); sfx.win(); alat.lengkung(0); rasa('senang', 6); ikan.scale.setScalar(BESAR[ke]); ikan.visible = true; if (!ke) seru('Farel', 'Dapat! Rizky, aku dapat ikan!'); else diam(); return pindah('dapat', ke ? 1.4 : 1);
        }
        case 'dapat': { h.prompt(null); const k = Math.min(1, t / 0.9); pelampung.position.lerpVectors(dari, V.set(S.x + 0.72, p.pos.y + 1.1, S.z), k); pelampung.position.y += Math.sin(k * Math.PI) * 0.7; ikan.position.copy(pelampung.position); ikan.position.y -= 0.14; ikan.rotation.set(-1.35 + Math.sin(t * 22) * 0.35, 0.4, 0, 'YXZ'); if (t < sampai || !sepi()) return; if (!ke) bilang(['Rizky', 'Tuh, kan! Kamu bisa!']); return kantongi(); }
        case 'puncak': // punggung dan ekornya sebentar kelihatan, senarnya kepeleset, lalu ia pergi
          h.prompt(null); if (t < 0.95) pelampung.position.set(dari.x + Math.sin(t * 11) * 0.06, AIR - 0.16, dari.z + Math.sin(t * 7) * 0.1); if (t - dt < 0.2 && t >= 0.2) cipratan(S.x + 1.9, dari.z, 1.4); if (t - dt < 0.95 && t >= 0.95) { cipratan(S.x + 2.4, dari.z, 1.6); alat.denyut = 0; dari.copy(pelampung.position); } if (t > sampai) pindah('lepas', 2.1); return;
        case 'lepas': if (t > sampai) { pindah('tawa'); bilang(['Rizky', 'Baru kali ini aku lihat orang dipancing ikan!']); } return;
        case 'tawa': if (t > 0.35) teman.tawa = true; if (t > 1.5) { rasa('senang', 9); if (aku.klip !== 'tertawa') aku.main('tertawa'); } if (t > 4.6 && sepi()) { teman.tawa = false; teman.goyang = true; mainkan('plung', { vol: 0.5, laju: 1.2 }); pindah('kailRizky', 1.1); } return;
        case 'kailRizky': if (aku.klip === 'tertawa' && t > 0.5) aku.main(null); if (t < sampai) return; teman.goyang = false; teman.tangkapan = kecil; teman.naikkan(true); kecil.visible = true; cipratan(teman.kail.x, teman.kail.z, 0.5); bilang(['Rizky', 'Eh, aku dapat! Aku menang! Yah, kecil banget.']); return pindah('ikanRizky');
        case 'ikanRizky': if (t < 3.2 || !sepi()) return; teman.tangkapan = null; jatuhV = 0; return pindah('dilepas', 1.9); // dilepas lagi: jatuh ke air di depan Rizky
        case 'dilepas': if (kecil.visible) { jatuhV += 9.8 * dt; kecil.position.y -= jatuhV * dt; kecil.rotation.x += dt * 3; if (kecil.position.y < AIR - 0.12) { kecil.visible = false; cipratan(kecil.position.x, kecil.position.z, 0.6); } } if (t > sampai) { bilang(...FIRASAT); beres(false); teman.berdiri = true; } return;
      }
    },
    akhir(dt) {
      if (simpan) { airnya(dt); return simpan.akhir?.(dt); } airnya(dt); if (!DI_AIR.has(fase)) return siap(dt);
      const besar = ke === 2, menarik = fase === 'adu' || (fase === 'puncak' && t < 0.95), kuat = menarik ? (d.input.held('interaksi') || fase === 'puncak' ? 1 : 0.35) : 0, melawan = menarik && (tarik.melawan || fase === 'puncak'), usaiBesar = (fase === 'puncak' && !menarik) || fase === 'lepas' || fase === 'tawa' || fase === 'kailRizky' || fase === 'ikanRizky' || fase === 'dilepas';
      const mau = fase === 'bidik' ? (tahan ? 0.35 + tenaga * 0.6 : 0.1) : fase === 'lempar' ? -0.12 : menarik ? 0.18 + kuat * 0.2 + Math.sin(t * 13) * 0.02 : fase === 'puncak' ? 0.8 : fase === 'dapat' ? 0.5 : fase === 'sambar' ? -0.06 : usaiBesar ? 0.6 : 0; naik += (mau - naik) * Math.min(1, dt * (fase === 'lempar' || (fase === 'puncak' && !menarik) ? 16 : 7));
      // ikan besar menyeret badannya ke depan; begitu lepas ia terdorong ke belakang, lalu tegak lagi
      const miring = besar && fase === 'adu' && t > 1 ? (melawan ? 0.15 : 0.06 - kuat * 0.1) + Math.sin(t * 9) * 0.012 : fase === 'puncak' ? (menarik ? 0.17 : -0.2) : fase === 'lepas' && t < 0.5 ? -0.14 : 0; condong += (miring - condong) * Math.min(1, dt * (fase === 'puncak' && !menarik ? 14 : 5));
      if (fase === 'bidik' || usaiBesar) { c.telapakTangan('R', V); if (usaiBesar) { V.x += 1.35 + Math.sin(umur * 2.6) * 0.04; V.y += 0.7; V.z -= 0.6; } else { V.x += 1.5 - naik * 0.9; V.y += 1.15 + naik * 0.5; } pelampung.position.lerp(V, Math.min(1, dt * (usaiBesar ? 7 : 14))); if (!alat.pelampung.visible || pelampung.position.distanceToSquared(V) > 36) pelampung.position.copy(V); }
      aku.mood = mood; aku.lihat = fase === 'puncak' || fase === 'lepas' ? 'riak' : fase === 'ikanRizky' || fase === 'dilepas' || (fase === 'kailRizky' && t > 0.4) ? 'kailRizky' : fase === 'tawa' || (kini && (fase === 'tunggu' || fase === 'lempar') && ke) ? 'Rizky' : 'pelampung'; aku.raihKe = 0; aku.tujuKiri = null;
      aku.update(dt, mulut(), (q, v) => (q === 'Rizky' ? kepalaRizky(v) : q === 'kailRizky' ? v.copy(teman.kail) : q === 'riak' ? v.set(Math.min(M.x, S.x + 7), AIR, M.z) : v.copy(pelampung.position)), true, UMPAN, true);
      const geter = melawan ? Math.sin(t * 31) * 0.025 : 0; c.lengan('R', -0.75 - naik * 0.8 + geter, 0.02, -0.75, 0.3); c.lengan('L', -0.95 - naik * 0.8 + geter, 0.02, -0.55, 0.45);
      if (Math.abs(condong) > 0.002) { c.root.quaternion.setFromAxisAngle(DEPAN, -condong).multiply(Qt.setFromAxisAngle(ATAS, p.yaw)); c.root.updateMatrixWorld(true); }
      alat.tampak(true); alat.lengkung(menarik ? 0.16 + kuat * 0.2 + (melawan ? 0.22 : 0) + tarik.tegang * 0.2 + (besar ? 0.14 : 0) : fase === 'sambar' ? 0.2 : fase === 'dapat' ? 0.1 : 0);
      if (fase === 'puncak' && t > 0.12 && t < 1.2) { const k = (t - 0.12) / 1.08; raksasa.visible = true; raksasa.position.set(S.x + 1.7 + k * 0.9, AIR - 0.42 + Math.sin(k * Math.PI) * 0.46, dari.z); raksasa.rotation.set(-0.45 + k * 1.35, Math.PI / 2 + Math.sin(t * 19) * 0.12, Math.sin(t * 8) * 0.15, 'YXZ'); } else raksasa.visible = false;
      alat.pegang(c, naik, menarik || fase === 'dapat' || fase === 'sambar' ? 0 : fase === 'bidik' || usaiBesar ? 0.03 : 0.35, dt);
    },
    get fov() { return simpan?.fov; },
    kamera(cam, lihat, dt) {
      if (simpan) return simpan.kamera!(cam, lihat, dt); const obrol = ke === 1 && fase === 'tunggu' && !sepi();
      if (fase === 'tawa' || fase === 'lepas') { V.set(S.x + 2.75, H + 0.8, S.z + 0.5); W.set(S.x, H + 0.45, S.z + 0.75); }
      else if (fase === 'kailRizky' || fase === 'ikanRizky' || fase === 'dilepas') { V.set(S.x + 2.55, H + 0.85, S.z + 0.5); W.set(S.x + 0.4, H + 0.5, S.z + 1.3); }
      else if (!stop && (fase === 'bangun' || fase === 'pulang' || fase === 'taruh' || fase === 'tutup')) { V.set(S.x + 2, H + 1.3, S.z + 0.3); W.set(S.x - 1.6, H + 0.6, S.z + 0.35); }
      else if (fase === 'puncak' || fase === 'sepi' || (fase === 'adu' && ke === 2)) { V.set(S.x + 0.25, H + 1.15, S.z - 3.3); W.set(S.x + 1.1, H + 0.15, S.z + 0.1); }
      else if (obrol) { V.set(S.x + 2.2, H + 0.95, S.z - 1.6); W.set(S.x + 0.05, H + 0.42, S.z + 0.7); }
      else if (u > 0.5) { const x = DI_AIR.has(fase) && fase !== 'dapat' ? 1.1 + (Q.x - S.x) * 0.3 : 0.25; V.set(S.x - 2.35, H + 1.7, S.z - 2); W.set(S.x + x, H + 0.35, S.z + 0.6); }
      else { V.set(p.pos.x - 2.9, H + 2, p.pos.z - 2.3); W.set(p.pos.x + 0.5, H + 0.6, p.pos.z + 0.3); }
      if (V.distanceToSquared(bidik) > 0.6) geser = 0; bidik.copy(V); geser += dt; const k = Math.min(1, dt * 2.6) * Math.min(1, geser / 0.7); cam.position.lerp(V, k); // berangkat pelan setiap berganti bidikan
      lihat.lerp(W, k); return true;
    },
    tutup() {
      simpan?.tutup(); simpan = null; diam(); h.prompt(null); h.ukur(null); teman.tengok = teman.bicara = teman.berdiri = teman.goyang = teman.tawa = false; teman.naikkan(false); teman.tangkapan = null; if (rak) rak.visible = true; rizkyBebas(true);
      if (u > 0) berdiri(); else { p.kendali = null; p.terpaku = false; } c.dudukan = null; c.root.rotation.set(0, p.yaw, 0); c.usaiEkspresi(); alat.buang(); raksasa.removeFromParent(); bersihkan(ikan, kecil, bayang, ...cincin); p.sync(0); d.input.yaw = Math.atan2(-2.1, stop ? 3.1 : -2.5); if (stop) d.luncur();
    },
  };
  /** Rizky meletakkan jorannya, lalu berjalan ke tempatnya untuk adegan berikutnya. */
  function rizkyBangun() { const r = riz(); if (!r || stop || r.dipegang || !teman.tergeletak) return; rizkyBebas(false); r.ke = { x: LETAK.dermaga.x, z: LETAK.dermaga.z }; r.laju = 1.3; }
};
const ATAS = new THREE.Vector3(0, 1, 0), DEPAN = new THREE.Vector3(0, 0, 1);
