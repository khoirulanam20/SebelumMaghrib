import * as THREE from 'three';
import { sfx, suaraDialog } from '../../core/audio';
import { resolveCircle } from '../../world/collision';
import { PLACES, walkHeight, type P2 } from '../../world/layout';
import { MISI } from '../misi';
import { Pemeran, type Titik } from '../pemeran';
import { memutari, tepi } from '../rute';
import { ANAK, BICARA, DEKAT, HENTI, IBU, Keliling, PERGI, SABAR, SAMPING, SEPI, anakJauh, sepi } from '../sepiAturan';
import { bolehNaik } from '../spekSepeda';
import { bersihkan, rakit } from './benda';
import type { Buat, Orang } from './jenis';

type Berjalan = Orang & { laju?: number; lari?: boolean; lewat?: { ke: P2; titik: P2[] } };
const RAMAI = 'Nanti dulu, Dek. Bapak lagi ada urusan.', TAGIH = 'Tagih pelan-pelan', TITIK = new THREE.Vector3();
const BALAI = ['Warga Balai 1', 'Warga Balai 2', 'Warga Balai 3'], WARGA = [0, 1, 2, 3, 4, 5, 6].map((i) => `Warga ${i}`), LAJU = 2.1, JARI = 0.11;
/** Lewat jam ini balainya tutup, dan misinya dilanjutkan besok. */
const SAMPAI = () => MISI.utangPakRt.langkah.cariSepi.sampai![0];
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);

/** Menunggu Pak RT sendirian. Ditagih di tempat ramai, ia hanya mengulang kalimatnya lalu pindah; tidak ada yang gagal. */
export const cariSepi: Buat = (d, usai) => {
  const { player: p, hud, input } = d, rt = d.orang('Pak RT') as Berjalan, K = new Keliling(), ambil = (n: string) => d.orang(n) as Berjalan | undefined;
  const balai = BALAI.map(ambil), ibu = ambil('Ibu Lewat'), anak = [ambil('Anak SD 1'), ambil('Anak SD 2')], punya = [rt, ...balai, ibu, ...anak].filter((n): n is Berjalan => !!n);
  const badan = new Map(punya.map((n) => [n, new Pemeran('', n.c, n)])), m = badan.get(rt)!, kepala = (q: Titik, v: THREE.Vector3) => (typeof q !== 'string' ? v.set(...q) : (q === 'Farel' ? p.char : rt.c).kepala(v));
  for (const n of punya) Object.assign(n, { patuh: true, dipegang: true, ke: undefined, mundur: false }); void suaraDialog.siap([RAMAI]);
  const bola = rakit([[new THREE.IcosahedronGeometry(JARI, 2), 0xe8743a], [new THREE.TorusGeometry(JARI * 0.985, 0.008, 5, 24), 0xf6ead0]]), arahBola = new THREE.Vector3(); d.scene.add(bola);
  /** `macet` = lama berjalan ke satu tempat, `ucap` = sisa kalimat atau gerakannya, `ajak` = lama ia mengajak ke samping balai (-1 = belum). */
  const tutup = SAMPAI(); let umur = 0, macet = 0, ucap = 0, ajak = -1, jauh = false, sunyi = false, siapLalu = false, tamat = false, tombol: { label: string; redup?: boolean } | null = null;

  /** Berjalan ke `q` memutari pohon, tiang, dan bangunan. */
  const ke = (n: Berjalan, q: P2, laju = LAJU, lari = false) => {
    if (jarak(n, q) < 0.15) return; n.ke = { x: q.x, z: q.z }; n.laju = laju; n.lari = lari; if (!lari) n.lewat = { ke: n.ke, titik: memutari(n, n.ke, (k) => tepi(k) || resolveCircle({ x: k.x, z: k.z }, 0.4)) }; badan.get(n)?.main(null);
  };
  const berangkat = () => { ke(rt, K.henti.di); m.lihat = null; m.mood = 'biasa'; if (ibu && K.h !== 1) ke(ibu, IBU.rumah, 1.2); };
  berangkat();
  const klip = (n: Berjalan | undefined, k: Pemeran['klip']) => { const q = n && badan.get(n); if (q && !n.ke && !q.klip) q.main(k); };
  /** Orang yang membuat tempat itu belum sepi. */
  const ramai = function* () { for (const n of balai) if (n) yield n; if (ibu) yield ibu; for (const n of anak) if (n) yield n; if (K.h !== SAMPING || K.jalan || K.t < SABAR) for (const w of WARGA) { const n = d.orang(w); if (n && !n.pergi) yield n; } };
  const selesai = () => { if (tamat) return; tamat = true; usai(); };

  return {
    bebas: true,
    get tombol() { return tombol; },
    update(dt) {
      umur += dt; if (ucap > 0) ucap -= dt; const f = p.pos, l = jarak(rt, f);
      if ((l > PERGI && jarak(PLACES.balai, f) > PERGI) || (ajak < 0 && d.s.hour >= tutup)) return d.batal();
      // ---------- Pak RT ----------
      const tuju = ajak < 0 ? K.henti.di : HENTI[SAMPING].di; let sampai = jarak(rt, tuju) < 0.4;
      if (!sampai && ucap <= 0) {
        if (!rt.ke) ajak < 0 ? berangkat() : ke(rt, tuju); macet += dt;
        if (macet > 25) { Object.assign(rt, { x: tuju.x, z: tuju.z, ke: undefined }); sampai = true; } // terjepit di jalan: jangan sampai pemain ikut terjebak
      }
      if (sampai) { macet = 0; rt.ke = undefined; }
      if (ajak >= 0) {
        ajak += dt; tombol = null; hud.keadaan('Ikut Pak RT ke samping balai', true); if (sampai) { rt.yaw = tuju.yaw; m.lihat = 'Farel'; }
        if ((sampai && l < 4.5) || ajak > 30) selesai(); return;
      }
      const jalan = K.jalan, dekat = l < DEKAT; if (K.langkah(dt, sampai, dekat)) berangkat();
      if (jalan && !K.jalan && ibu && K.h === 1) ke(ibu, IBU.temu, 1.25);
      if (!K.jalan) {
        if (ucap <= 0) rt.yaw = K.henti.di.yaw; m.lihat = l < 5 ? 'Farel' : null;
        // tertinggal jauh: ia pura-pura membaca pengumuman sampai Farel menyusul
        klip(rt, !dekat ? 'amati' : K.h === 0 ? 'pinggang' : K.h === SAMPING ? 'lesu' : 'lipatTangan');
      }
      // ---------- yang meramaikan ----------
      if (K.h === 0 && !K.jalan) balai.forEach((n, i) => klip(n, Math.floor(K.t / 2.2) % 3 === i ? 'bicaraA' : null));
      if (ibu && !ibu.ke) { if (jarak(ibu, IBU.temu) < 0.6) { ibu.yaw = IBU.temu.yaw; if (K.h === 1 && !K.jalan) klip(ibu, 'bicaraC'); } else ibu.yaw = IBU.rumah.yaw; }
      const j = anakJauh(K.h, !K.jalan, K.t); if (j !== jauh) { jauh = j; if (j) sfx.operBola(); anak.forEach((n, i) => n && ke(n, (j ? ANAK.jauh : ANAK.dekat)[i], j ? 3.4 + i * 0.3 : 2.6, true)); }
      anak.forEach((n, i) => { if (n && !n.ke) { n.yaw = (jauh ? ANAK.jauh : ANAK.dekat)[i].yaw; klip(n, Math.floor(umur / 1.6) % 2 === i ? 'tiruTendang' : null); } });
      // ---------- tombol ----------
      const boleh = !K.jalan && l < BICARA && ucap <= 0, tadi = sunyi; sunyi = sepi(rt, ramai()); tombol = null;
      // selalu tertulis: ia ke mana, masih ramai atau tidak, dan kapan saatnya
      const siap = sunyi && !K.jalan; let banyak = 0; if (!siap) for (const n of ramai()) if (jarak(n, rt) < SEPI) banyak++;
      hud.keadaan(K.jalan ? `Pak RT jalan ke ${K.henti.nama}` : !sunyi ? `Masih ramai, ${banyak} orang di dekat Pak RT` : l < BICARA ? 'Sepi! Tagih sekarang' : 'Sepi! Dekati Pak RT', siap);
      if (siap && !(tadi && siapLalu)) sfx.coin(); siapLalu = siap;
      if (boleh) {
        tombol = { label: TAGIH, redup: !sunyi };
        if (input.hit('interaksi')) {
          tombol = null; rt.yaw = Math.atan2(f.x - rt.x, f.z - rt.z);
          if (sunyi) { if (K.h === SAMPING) return selesai(); ajak = 0; macet = 0; m.lihat = 'Farel'; m.main('telunjuk'); ucap = 1.3; }
          else { ucap = 2.6; m.main('kecut'); m.mood = 'malu'; hud.gumam('Pak RT', RAMAI, 3.2); K.berangkat(); }
        }
      } else if (!p.aksi) { // sepedanya tetap bisa dinaiki dan dituruni
        const b = p.riding ? null : p.sepedaDekat((q) => bolehNaik(d.s, q === p.milik));
        if (p.riding ? p.speed < 0.6 : b!.d < 1.4) { tombol = { label: p.riding ? `Turun dari ${p.bike.jenis}` : 'Naik sepeda' }; if (input.hit('interaksi')) p.riding ? p.naikTurun() : p.naikTurun(b!.b); }
      }
      if (umur > 1.4 && umur - dt <= 1.4) hud.toast('Tunggu sampai nggak ada orang di dekat Pak RT', 4);
    },
    akhir(dt) {
      if (umur > 0.75) for (const [n, q] of badan) if (n.c.root.visible) q.update(dt, n === rt && ucap > 0 && ajak < 0 ? suaraDialog.keras() : -1, kepala, true, TITIK, !!n.ke); // sebelum itu badannya masih dilepas adegan
      // bolanya di antara kedua anak, atau menggelinding mendahului mereka
      const [a, b] = jauh ? ANAK.jauh : ANAK.dekat, x = (a.x + b.x) / 2 + Math.sin(umur * 2) * 0.35 * Math.sin(a.yaw), z = (a.z + b.z) / 2 + Math.sin(umur * 2) * 0.35 * Math.cos(a.yaw), y = bola.position;
      if (umur <= dt) y.set(x, 0, z); const k = 1 - Math.exp(-dt * 1.6), gx = (x - y.x) * k, gz = (z - y.z) * k, g = Math.hypot(gx, gz); y.set(y.x + gx, walkHeight(y.x, y.z) + JARI, y.z + gz); if (g > 1e-4) bola.rotateOnWorldAxis(arahBola.set(gz / g, 0, -gx / g), g / JARI);
    },
    tutup() {
      hud.keadaan(null); hud.prompt(null); bersihkan(bola); for (const [n, q] of badan) { q.rig.usaiEkspresi(); Object.assign(n, { patuh: false, dipegang: false, ke: undefined, laju: undefined, lari: false, lewat: undefined }); }
    },
  };
};
