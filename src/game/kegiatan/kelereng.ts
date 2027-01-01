import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { wrap } from '../../actors/player';
import { LINGKARAN, PLACES, walkHeight, type P2 } from '../../world/layout';
import { kacaKelereng } from '../../world/bendaHalus';
import { bersihkan } from './benda';
import { layar, tulisanTombol } from '../../core/setelan';
import { sedang } from '../misi';
import { TARUHAN } from '../state';
import { Pemeran, type Titik } from '../pemeran';
import { duniaLepas, siapkanFisika, type DuniaLepas, type Lepas } from '../fisika';
import type { Buat, Orang } from './jenis';

const R = 0.055, C = PLACES.kelereng, SASARAN = 7, GESEK = 1.15, KENCANG = 5.2;
type Bergerak = Orang & { laju?: number };
interface Butir { x: number; z: number; vx: number; vz: number; m: THREE.Mesh; keluar: boolean; gacuk?: boolean; /** Sudah di luar garis: hasilnya sudah pasti, jadi geraknya diserahkan ke mesin fisika. */ lepas?: Lepas }
type Nama = 'Farel' | 'Rizky' | 'Nabila';
/** Kelereng lingkaran: yang mendorong kelereng keluar garis boleh menyimpannya. Bergiliran sampai habis. Di luar cerita, Farel memasang TARUHAN butir dan lawannya siapa saja yang sedang di benteng. */
export const kelereng: Buat = (d, usai) => {
  const p = d.player, h = d.hud, y0 = walkHeight(C.x, C.z) + 0.03 + R; if (p.riding) p.toggleBike(); void siapkanFisika();
  const cerita = sedang(d.s, 'temanPertama', 'kelereng'), diSini = (n: Nama) => { const o = d.orang(n); return !!o && !o.pergi && Math.hypot(o.x - C.x, o.z - C.z) < 8; };
  const PEMAIN: Nama[] = ['Farel', ...(['Rizky', 'Nabila'] as const).filter((n) => cerita || diSini(n))], AKHIR = PEMAIN.length - 1; let dipasang = cerita ? 0 : TARUHAN; d.s.kelereng -= dipasang;
  const bola = new THREE.SphereGeometry(R, 28, 20), warna = [0x3f8fd8, 0xe2574c, 0x59b36a, 0xf0b93a, 0x9a63c4, 0x46b8b0, 0xf08a3c];
  const buat = (w: number, x: number, z: number, gacuk = false): Butir => { const m = new THREE.Mesh(bola, kacaKelereng(w)); m.castShadow = true; m.scale.setScalar(gacuk ? 1.25 : 1); d.scene.add(m); return { x, z, vx: 0, vz: 0, m, keluar: false, gacuk }; };
  const sasaran = Array.from({ length: SASARAN }, (_, i) => { const a = i * 1.05, r = i ? 0.3 : 0; return buat(warna[i], C.x + Math.cos(a) * r, C.z + Math.sin(a) * r); });
  const gacuk = buat(0xf4f1ea, C.x, C.z, true), semua = [...sasaran, gacuk], skor: Record<Nama, number> = { Farel: 0, Rizky: 0, Nabila: 0 };
  const pita = (lebar: number, warna: number, opacity: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(lebar, 1).translate(0, 0.5, 0).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })); d.scene.add(m); return m; };
  const garis = pita(0.03, 0xfff6d8, 0.85), belok = pita(0.022, 0x9be7ff, 0.9), isi = pita(0.05, 0xff8a2b, 0.95), KAM = new THREE.Vector3(), T = tulisanTombol; isi.renderOrder = 1;
  const aku = new Pemeran('Farel', p.char, null), lawan: Record<string, Pemeran | undefined> = {}; for (const n of PEMAIN.slice(1)) { const o = d.orang(n); if (o) { o.patuh = true; o.ke = undefined; lawan[n] = new Pemeran(n, o.c, o as Bergerak); } }
  let giliran = 0, sudut = Math.atan2(p.pos.x - C.x, p.pos.z - C.z), bidik = 0, tenaga = 0, tahan = 0, fase: 'bidik' | 'gulir' | 'jeda' | 'selesai' = 'bidik', t = 0, dapat = 0, putaran = 0, tambah = 0, rencana = { bidik: 0, tenaga: 0 };
  // di dalam garis tetap memakai rumus, supaya sama dengan garis bidikannya. Yang keluar menggelinding bebas di tanah
  let dunia: DuniaLepas | null = null, pemukul: Lepas | null = null; const P = new THREE.Vector3(), S = new THREE.Vector3(), W = new THREE.Vector3(), alas = (x: number, z: number) => walkHeight(x, z) + (Math.hypot(x - C.x, z - C.z) < 1.76 ? 0.03 : 0.004);
  const lepaskan = (q: Butir) => {
    if (!dunia && (dunia = duniaLepas(alas, 0.1))) pemukul = dunia.tambah({ bentuk: { bola: R * 1.25 }, di: P.set(gacuk.x, y0 + R * 0.25, gacuk.z), lenting: 0.8, gesek: 0.3, diatur: true });
    q.lepas = dunia?.tambah({ bentuk: { bola: R }, di: P.set(q.x, y0, q.z), putar: q.m.quaternion, laju: S.set(q.vx, 0, q.vz), pusing: W.set(q.vz / R, 0, -q.vx / R), lenting: 0.6, gesek: 0.5, hambat: [1.6, 1.6] });
  };
  const gulirLuar = (dt: number) => { if (!dunia) return; const laju = Math.hypot(gacuk.vx, gacuk.vz), lewat = fase === 'gulir' && laju > 0.03; pemukul?.ke(gacuk.x, y0 + R * 0.25, gacuk.z, lewat); dunia.langkah(dt, lewat); let keras = 0; for (const q of sasaran) if (q.lepas?.hidup) { q.lepas.pasang(q.m); q.x = q.m.position.x; q.z = q.m.position.z; const v = q.lepas.laju; q.vx = v.x; q.vz = v.z; keras = Math.max(keras, q.lepas.benturan()); } if (keras > 0.5) sfx.kelereng(keras / 4); };
  const siapa = () => PEMAIN[giliran], sisa = () => sasaran.filter((q) => !q.keluar);
  const pasang = () => { // gacuk di garis lingkaran, menghadap ke tengah
    gacuk.x = C.x + Math.sin(sudut) * LINGKARAN * 0.96; gacuk.z = C.z + Math.cos(sudut) * LINGKARAN * 0.96; gacuk.vx = gacuk.vz = 0; gacuk.keluar = false; gacuk.m.visible = true;
  };
  const siap = () => {
    fase = 'bidik'; t = 0; dapat = 0; tahan = 0; bidik = 0; if (giliran === 0) putaran++; pasang();
    if (giliran) { // lawan memilih sasaran terdekat; bidikannya tidak sempurna
      const n = d.orang(siapa())!; sudut = Math.atan2(n.x - C.x, n.z - C.z) + (Math.random() - 0.5) * 0.7; pasang();
      const q = sisa().sort((a, b) => Math.hypot(a.x - gacuk.x, a.z - gacuk.z) - Math.hypot(b.x - gacuk.x, b.z - gacuk.z))[Math.floor(Math.random() * 2)] ?? sisa()[0];
      rencana = { bidik: wrap(Math.atan2(q.x - gacuk.x, q.z - gacuk.z) - (sudut + Math.PI)) + (Math.random() - 0.5) * (siapa() === 'Rizky' ? 0.42 : 0.3), tenaga: 0.3 + Math.random() * 0.4 };
    } else { sudut = Math.atan2(p.pos.x - C.x, p.pos.z - C.z); pasang(); if (putaran > 1) h.toast('Giliranmu', 1.2); }
  };
  const sentil = (k: number) => { const a = sudut + Math.PI + bidik, v = 0.9 + k * KENCANG; gacuk.vx = Math.sin(a) * v; gacuk.vz = Math.cos(a) * v; sfx.kelereng(0.4); fase = 'gulir'; t = 0; };
  const fisika = (dt: number) => {
    for (const q of semua) if (!q.lepas?.hidup) { const v = Math.hypot(q.vx, q.vz), n = Math.max(0, v - GESEK * dt * (1 + v * 0.35) * (q.keluar ? 2.5 : 1)); if (v) { q.vx *= n / v; q.vz *= n / v; } q.x += q.vx * dt; q.z += q.vz * dt; }
    for (let i = 0; i < semua.length; i++) for (let j = i + 1; j < semua.length; j++) {
      const a = semua[i], b = semua[j]; if (a.keluar || (b.keluar && !b.gacuk)) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), m = R * (b.gacuk ? 2.25 : 2); if (l >= m || !l) continue;
      const nx = dx / l, nz = dz / l, s = (m - l) / 2; a.x -= nx * s; a.z -= nz * s; b.x += nx * s; b.z += nz * s;
      const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const k = v * 0.96; a.vx -= k * nx; a.vz -= k * nz; b.vx += k * nx; b.vz += k * nz; sfx.kelereng(v / 3);
    }
    for (const q of sasaran) if (!q.keluar && Math.hypot(q.x - C.x, q.z - C.z) > LINGKARAN + R) { q.keluar = true; dapat++; skor[siapa()]++; sfx.coin(); lepaskan(q); }
  };
  /** Garis bidikan dari gacuk: berhenti di kelereng pertama yang kena, lalu garis pendek ke arah kelereng itu akan terdorong. */
  const ramalan = (a: number) => {
    const sx = Math.sin(a), sz = Math.cos(a); let l = 2 * LINGKARAN, kena: Butir | null = null;
    for (const q of sasaran) if (!q.keluar) { const dx = q.x - gacuk.x, dz = q.z - gacuk.z, maju = dx * sx + dz * sz, samping = dx * dx + dz * dz - maju * maju, m = (R * 2.25) ** 2; if (maju <= 0 || samping >= m) continue; const j = maju - Math.sqrt(m - samping); if (j < l) { l = Math.max(0.02, j); kena = q; } }
    return { l, kena, arah: kena ? Math.atan2(kena.x - gacuk.x - sx * l, kena.z - gacuk.z - sz * l) : 0 };
  };
  const papan = () => h.ukur(tahan > 0 && giliran === 0 ? tenaga : 0, PEMAIN.map((n) => `${n} ${skor[n]}`).join('  ·  '), 'kelereng');
  /** Tempat jongkok di samping garis bidikan, supaya tangan kanannya pas di gacuk. */
  const jongkok = (a: number): P2 => ({ x: gacuk.x - Math.sin(a) * 0.27 + Math.cos(a) * 0.36, z: gacuk.z - Math.cos(a) * 0.27 - Math.sin(a) * 0.36 });
  const petunjuk = (ya: boolean) => { if (ya === ditunjuk) return; ditunjuk = ya; h.ajar(ya ? (layar.sentuh ? [['Sisi kanan', 'geser untuk membidik'], ['Jempol kiri', 'pindah tempat']] : [['Mouse', 'membidik'], [`${T('maju')} ${T('mundur')}`, 'pindah tempat'], [`${T('interaksi')} / klik`, 'tahan untuk tenaga']]) : null); };
  const kepala = (q: Titik, ke: THREE.Vector3) => (typeof q !== 'string' ? ke.set(...q) : (q === 'Farel' ? p.char : lawan[q]?.rig ?? p.char).kepala(ke));
  const TITIK = new THREE.Vector3(), diGacuk = (v: THREE.Vector3) => v.set(gacuk.x, y0 + 0.03, gacuk.z);
  let ditunjuk = false, yaw = d.input.yaw, arahKam = sudut + Math.PI, usaiT = 0, menang = false; const semula = { x: p.pos.x, z: p.pos.z };
  h.gumam('Nabila', 'Jangan main curang. Aku lihat, lho.', 3.4); siap();
  return {
    bebas: false, terus: true, fov: 46,
    // di tengah taruhan dihitung menyerah: yang sudah keluar garis tetap disimpan, pasangannya hilang
    get berhenti() { return cerita ? undefined : fase === 'selesai' ? null : () => { fase = 'selesai'; h.prompt(null); petunjuk(false); d.s.kelereng += skor.Farel; dipasang = 0; h.toast('Kamu menyerah. Kelereng taruhannya hilang', 2.6); sfx.fail(); usaiT = 0.7; }; },
    update(dt) {
      t += dt; const geser = d.input.yaw - yaw; yaw = d.input.yaw; if (fase === 'selesai') { if (usaiT > 0 && (usaiT -= dt) <= 0) usai(menang ? 'menang' : 'kalah'); return; }
      petunjuk(giliran === 0 && putaran === 1 && fase === 'bidik');
      if (fase === 'bidik' && giliran === 0) {
        const a = d.input.axis(), halus = tahan ? 0.35 : 1; bidik = Math.max(-1.1, Math.min(1.1, bidik + geser * 0.45 * halus - a.x * dt * 0.45 * halus)); if (!tahan && Math.abs(a.y) > 0.25) { sudut += a.y * dt * 0.9; pasang(); }
        const tekan = d.input.held('interaksi') || d.input.klik.tahan;
        if (tekan && t > 0.35) { tahan += dt; const k = (tahan * 0.85) % 2; tenaga = k > 1 ? 2 - k : k; } else if (tahan && !tekan) { sentil(tenaga); tahan = 0; }
        h.prompt(fase === 'bidik' ? (tahan ? 'Lepas untuk menyentil' : 'Tahan untuk tenaga') : null);
      } else if (fase === 'bidik') { bidik += (rencana.bidik - bidik) * Math.min(1, dt * 3); if (t > 1.9) { bidik = rencana.bidik; sentil(rencana.tenaga); } }
      else if (fase === 'gulir') {
        for (let i = 0; i < 4; i++) fisika(dt / 4);
        if (t > 0.3 && semua.every((q) => Math.hypot(q.vx, q.vz) < 0.02 || (q.keluar && !q.gacuk))) {
          if (dapat) h.toast(giliran ? `${siapa()} dapat ${dapat}` : dapat > 1 ? `Dapat ${dapat} sekaligus!` : 'Dapat satu!', 1.5);
          if (!sisa().length || (putaran >= 5 && giliran === AKHIR)) {
            fase = 'selesai'; h.prompt(null); petunjuk(false); menang = skor.Farel === Math.max(...Object.values(skor)); menang ? sfx.win() : sfx.fail(); usaiT = 1.1; papan(); d.s.kelereng += skor.Farel; dipasang = 0;
            if (!cerita) { const u = skor.Farel - TARUHAN; h.toast(u > 0 ? `Untung ${u} kelereng. Sekarang punya ${d.s.kelereng}` : u ? `Rugi ${-u} kelereng. Sisa ${d.s.kelereng}` : `Balik modal. Kelerengmu tetap ${d.s.kelereng}`, 3); }
            if (!cerita) h.gumam('Nabila', menang ? 'Hm. Boleh juga. Besok aku balas.' : 'Nggak nangis. Lulus.', 3); // di dalam cerita, ini dilanjutkan cutscene
            return;
          }
          // yang dapat main lagi; lawan paling banyak sekali, supaya Farel tidak lama menunggu
          if (!dapat || (giliran && tambah)) { giliran = (giliran + 1) % PEMAIN.length; tambah = 0; } else if (giliran) tambah++; else putaran--;
          fase = 'jeda'; t = 0;
        }
      } else if (t > 0.6) siap();
      papan(); if (fase !== 'bidik') h.prompt(null);
    },
    akhir(dt) {
      gulirLuar(dt); for (const q of semua) { if (q.lepas?.hidup) continue; q.m.position.set(q.x, y0 + (q.gacuk ? R * 0.25 : 0), q.z); const v = Math.hypot(q.vx, q.vz); if (v > 0.01) q.m.rotateOnWorldAxis(new THREE.Vector3(q.vz / v, 0, -q.vx / v), (v * dt) / R); }
      const a = sudut + Math.PI + bidik, r = ramalan(a), y = y0 - R + 0.012, lihat = fase === 'bidik', pasangGaris = (m: THREE.Mesh, x: number, z: number, arah: number, l: number, dy = 0) => { m.position.set(x, y + dy, z); m.rotation.y = arah; m.scale.z = l; };
      garis.visible = lihat; pasangGaris(garis, gacuk.x, gacuk.z, a, r.l); belok.visible = lihat && !!r.kena; if (r.kena) pasangGaris(belok, r.kena.x, r.kena.z, r.arah, 0.34);
      const kuat = giliran ? rencana.tenaga * Math.min(1, t / 1.9) : tahan ? tenaga : 0; isi.visible = lihat && kuat > 0.01; pasangGaris(isi, gacuk.x, gacuk.z, a, r.l * Math.max(0.01, kuat), 0.004);
      // yang bergiliran jongkok dengan jari di gacuknya; yang lain menonton
      const main = giliran === 0 && (fase === 'bidik' || (fase === 'gulir' && t < 0.7)), tengah: Titik = [C.x, y0, C.z];
      if (main && fase === 'bidik') { const q = jongkok(a); p.pos.x += (q.x - p.pos.x) * Math.min(1, dt * 10); p.pos.z += (q.z - p.pos.z) * Math.min(1, dt * 10); } p.pos.y = walkHeight(p.pos.x, p.pos.z);
      p.yaw += wrap((main ? a : Math.atan2(C.x - p.pos.x, C.z - p.pos.z)) - p.yaw) * Math.min(1, dt * 10); p.char.root.position.copy(p.pos); p.char.root.rotation.set(0, p.yaw, 0);
      const gaya = (m: Pemeran, ya: boolean) => { if (ya && m.klip !== 'pungut') m.main('pungut'); if (!ya && m.klip === 'pungut') m.main(null); m.lihat = tengah; m.tuju = diGacuk; m.raihKe = ya && fase === 'bidik' ? 1 : 0; };
      gaya(aku, main); aku.update(dt, -1, kepala, true, TITIK);
      for (const n of PEMAIN.slice(1)) {
        const m = lawan[n], o = m?.orang as Bergerak | undefined; if (!m || !o) continue; const giliranku = siapa() === n && (fase === 'bidik' || (fase === 'gulir' && t < 0.7));
        if (giliranku && fase === 'bidik') { const q = jongkok(a), l = Math.hypot(q.x - o.x, q.z - o.z); if (l > 0.14 && t < 1.1) { o.ke = q; o.laju = 1.9; } else { o.ke = undefined; o.yaw = a; } } else if (!giliranku) o.yaw = Math.atan2(C.x - o.x, C.z - o.z);
        gaya(m, giliranku && !o.ke); m.update(dt, -1, kepala, true, TITIK, !!o.ke);
      }
    },
    kamera(c, lihat, dt) {
      // di belakang gacuk searah bidikan; selama bolanya menggelinding kameranya diam
      const a = sudut + Math.PI + bidik * 0.85; if (fase === 'bidik') arahKam += wrap(a - arahKam) * Math.min(1, dt * (giliran ? 3.4 : 7)); const s = Math.sin(arahKam), k = Math.cos(arahKam), jauh = giliran ? 1.55 : 1.3, X = C.x - s * LINGKARAN * 0.96, Z = C.z - k * LINGKARAN * 0.96, u = Math.min(1, dt * 6), kanan = giliran ? 0.6 : 0.42;
      c.position.lerp(KAM.set(X - s * jauh - k * kanan, y0 + (giliran ? 1.6 : 1.5), Z - k * jauh + s * kanan), u); lihat.lerp(KAM.set(C.x - s * 0.1, y0, C.z - k * 0.1), u); return true;
    },
    tutup() {
      dunia?.buang();
      d.s.kelereng += dipasang; dipasang = 0; // berhenti di tengah permainan: taruhannya kembali
      h.ukur(null); h.prompt(null); petunjuk(false); p.char.usaiEkspresi(); for (const m of Object.values(lawan)) if (m?.orang) { m.rig.usaiEkspresi(); Object.assign(m.orang, { patuh: false, ke: undefined, laju: undefined }); }
      if (!cerita) { p.teleport(semula.x, semula.z); d.input.yaw = p.yaw + Math.PI; }
      for (const g of [garis, belok, isi]) { (g.material as THREE.Material).dispose(); bersihkan(g); } for (const q of semua) { q.m.removeFromParent(); (q.m.material as THREE.Material).dispose(); } bola.dispose();
    },
  };
};
