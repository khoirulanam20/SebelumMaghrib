// Belajar main bola bersama Rangga: menggiring, mengoper, lalu menendang ke gawang yang kosong.
import { Pemeran, bacaan, type Titik } from '../pemeran';
import { sfx, suaraDialog } from '../../core/audio';
import { FIELD, type P2 } from '../../world/layout';
import type { Pejalan } from '../pemandu';
import { BUBAR_BOLA } from '../tokoh';
import type { Buat } from './jenis';

const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Bagian yang sedang dipelajari. Namanya tersimpan di `s.pilih`, jadi yang pergi di tengah latihan melanjutkan dari sini. */
const BAGIAN = ['giring', 'oper', 'tembak', 'rayakan'] as const, SIMPAN = 'anakKota.latihan';
const G = FIELD.x - FIELD.hw, di = (x: number, z: number): P2 => ({ x: G + x, z: FIELD.z + z });
/** Tempat Rangga menunggu di tiap bagian, dihitung dari gawang barat. */
const TUNGGU = di(14, -4), OPER = [di(9.5, -7), di(11, 1.5)], SAMPING = di(4, -4.6);
/** Lama tombol ditahan untuk melewati satu bagian, dan lama macet sebelum caranya ditawarkan (detik). */
const LEWATI = 1.1, MACET = 22;
/** Kalimat selama latihan, supaya rekamannya dimuat lebih dulu. */
export const KATA_LATIHAN: [string, string][] = [
  ['Rangga', 'Makanya latihan. Bawa bolanya ke sini!'], ['Rangga', 'Pelan aja. Kalau lari, bolanya gampang lepas.'], ['Rangga', 'Oper! Oper sini!'], ['Rangga', 'Nah, gitu. Sekali lagi!'],
  ['Rangga', 'Tuh, gawangnya kosong. Tendang yang kencang!'], ['Rangga', 'Pegangin sandalmu!'], ['Farel', 'Gol! Gol!'], ['Rangga', 'Besok main lagi. Pakai sepatu, ya.'],
];
const [SINI, PELAN, MINTA, LAGI, KENCANG, SANDAL, GOL, BESOK] = KATA_LATIHAN;

export const latihan: Buat = (d, usai) => {
  const { ball, player: p, hud, input } = d, n = d.orang('Rangga') as Pejalan & { lari?: boolean; laju?: number }, asal = { x: n.x, z: n.z, patuh: n.patuh, laju: n.laju };
  let b = Math.max(0, BAGIAN.indexOf(d.s.pilih[SIMPAN] as (typeof BAGIAN)[number])), t = 0, tamat = false;
  const dia = new Pemeran('Rangga', n.c, n), farel = new Pemeran('Farel', p.char, null), titik = (q: Titik, v: Parameters<Pemeran['rig']['kepala']>[0]) => (q === 'Farel' ? p.char : n.c).kepala(v);
  Object.assign(n, { patuh: true, dipegang: true, ke: undefined, duduk: undefined }); dia.mood = 'senang'; void suaraDialog.siap(KATA_LATIHAN.map((k) => k[1]));

  // ---------- kalimat ----------
  const antre: [string, string][] = [], sudah = new Set<string>(); let kini: [string, string] | null = null, kt = 0, lama = 0, farelAktif = false;
  const kata = (k: [string, string], sekali = true) => { if ((sekali && sudah.has(k[1])) || kini === k || antre.includes(k)) return; sudah.add(k[1]); antre.push(k); };
  const bicara = (dt: number) => {
    if (kini) { kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(kini[1])) + 1); if (kt >= lama) { kini = null; hud.gumam(null); } return; }
    const k = antre.shift(); if (k) { kini = k; kt = 0; lama = bacaan(k[1]); hud.gumam(k[0], k[1], 30); }
  };

  // ---------- Rangga ----------
  const ke = (q: P2) => { if (jarak(n, q) < 0.4) { n.ke = undefined; return true; } n.ke = { x: q.x, z: q.z }; n.lari = jarak(n, q) > 2; n.laju = n.lari ? 4.4 : 1.8; return false; };
  /** Lama bola di kaki Rangga; -1 = tidak ada. */
  let kaki = -1, jeda = 0, operan = 0, dioper = false, punya = false, lepas = 0, minta = 0, tahan = 0, macet = 0;
  const tangkap = (dt: number) => {
    const v = Math.hypot(ball.vel.x, ball.vel.z); jeda -= dt;
    if (punya && !ball.dikuasai) { dioper = v > 3; lepas = 0; } punya = ball.dikuasai; lepas += dt;
    if (kaki < 0) {
      if (!ball.lepas || ball.jala || jeda > 0 || ball.pos.y > 1.1) return ball.lepas || ke(OPER[Math.min(operan, 1)]);
      const l = jarak(ball.pos, n); if (l < 0.85) { kaki = 0; n.ke = undefined; sfx.operBola(); if (dioper) { operan++; if (operan === 1) kata(LAGI); } dioper = false; return true; }
      // operan yang meleset dikejar, asal tidak direbut dari kaki Farel
      const kejar = !ball.diluar && l < 16 && (dioper ? lepas > 0.25 : lepas > 1.2) && jarak(ball.pos, p.pos) > 2.2; return kejar ? ke({ x: ball.pos.x + ball.vel.x * 0.25, z: ball.pos.z + ball.vel.z * 0.25 }) : ke(OPER[Math.min(operan, 1)]);
    }
    const lalu = kaki; kaki += dt; n.yaw = Math.atan2(p.pos.x - n.x, p.pos.z - n.z); const s = Math.sin(n.yaw), c = Math.cos(n.yaw);
    if (kaki < 0.62) ball.giring(n.x + s * 0.36 + c * 0.1, n.z + c * 0.36 - s * 0.1); if (lalu < 0.49 && kaki >= 0.49) dia.main('tendang');
    if (kaki >= 0.62) { ball.sodor(p.pos, Math.min(9.5, 2.4 + jarak(ball.pos, p.pos) * 1.05)); kaki = -1; jeda = 0.9; dia.lihat = 'Farel'; if (operan >= 2) pindah(2); }
    return true;
  };
  /** Pandangan ikut berputar ke tempat yang perlu dilihat, sampai pemain memutarnya sendiri. */
  let pandang: { ke: P2; t: number; yaw: number } | null = null;
  const memandang = (dt: number) => {
    const q = pandang; if (!q) return; if (Math.abs(input.yaw - q.yaw) > 0.002 || (q.t += dt) > 1.8) { pandang = null; return; }
    const a = Math.atan2(p.pos.x - q.ke.x, p.pos.z - q.ke.z) - input.yaw; input.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 2.6 * Math.min(1, q.t * 2)); q.yaw = input.yaw;
  };
  const pindah = (q: number) => {
    b = q; t = minta = macet = 0; kaki = -1; dioper = false; d.s.pilih[SIMPAN] = BAGIAN[b]; dia.main(null);
    if (b === 0 || b === 2) pandang = { ke: b ? di(0, 0) : TUNGGU, t: 0, yaw: input.yaw };
    if (b === 0) kata(SINI); if (b === 1) kata(MINTA); if (b === 2) kata(KENCANG); if (b === 3) { sudah.delete(GOL[1]); kata(GOL); dia.main('sorak'); farel.main('sorak'); farel.mood = 'senang'; }
  };
  // bola yang entah di mana dibawa ke dekat Farel; di awal latihan Rangga yang mengopernya
  if (b === 0 && jarak(p.pos, n) < 5 && jarak(ball.pos, n) < 3) { const a = Math.atan2(p.pos.x - n.x, p.pos.z - n.z), l = jarak(p.pos, n) - 0.75; ball.gulir(ball.pos, { x: n.x + Math.sin(a) * l, z: n.z + Math.cos(a) * l }, 0.9); dia.main('tendang'); }
  else if (jarak(ball.pos, p.pos) > 22) ball.taruh(jepit(p.pos.x, G + 4, G + 50), jepit(p.pos.z, FIELD.z - 15, FIELD.z + 15));
  pindah(b);

  return {
    bebas: true, get bola() { return { boleh: b < 3 && b > 0, label: b === 3 ? null : ball.dikuasai ? [null, 'Ketuk: oper ke Rangga', 'Tahan lalu lepas: tendang'][b] : macet > MACET ? 'Tahan: lewati latihan ini' : null }; },
    gol() { if (b < 3) pindah(3); },
    update(dt) {
      t += dt; bicara(dt); memandang(dt); if (d.s.hour >= BUBAR_BOLA && b < 3) { d.s.pilih[SIMPAN] = BAGIAN[3]; b = 3; t = 3; antre.length = 0; }
      if (b < 3) {
        const jauh = Math.max(Math.abs(p.pos.x - FIELD.x) - FIELD.hw, Math.abs(p.pos.z - FIELD.z) - FIELD.hd); if (jauh > 14) return d.batal(); // pergi dari lapangan: Rangga menunggu, latihannya dilanjutkan nanti
        macet += dt; const bisa = !ball.dikuasai && input.held('interaksi') && (tahan > 0 || input.hit('interaksi')); if (tahan && !bisa) hud.ukur(null); tahan = bisa ? tahan + dt : 0;
        if (tahan > 0.3) hud.ukur(jepit((tahan - 0.3) / (LEWATI - 0.3), 0, 1), 'Lewati', true); if (tahan > LEWATI) { tahan = 0; hud.ukur(null); return pindah(b + 1); }
      }
      if (b !== 1) { if (!n.ke) n.yaw = Math.atan2(p.pos.x - n.x, p.pos.z - n.z); }
      if (b === 0) {
        const sampai = ke(TUNGGU); if (ball.dikuasai && p.speed > 4.6) kata(PELAN); if (sampai && !ball.dikuasai && (minta += dt) > 12) { minta = 0; dia.main('lambai'); }
        if (sampai && ball.dikuasai && jarak(p.pos, n) < 3.4) pindah(1);
      } else if (b === 1) {
        tangkap(dt); if (!n.ke) n.yaw = Math.atan2(p.pos.x - n.x, p.pos.z - n.z);
        if (b === 1 && ball.dikuasai && (minta += dt) > 8) { minta = 0; kata(MINTA, false); dia.main('lambai'); }
      } else if (b === 2) { ke(SAMPING); if (ball.dikuasai && input.held('interaksi')) kata(SANDAL); }
      else {
        const q = { x: p.pos.x + Math.sin(p.yaw + 0.5) * 1.5, z: p.pos.z + Math.cos(p.yaw + 0.5) * 1.5 }; if (t < 3 && jarak(n, p.pos) > 2) ke(q); else n.ke = undefined;
        if (dia.klip === 'sorak' && t > 2.6) { dia.main(null); farel.main(null); } if (t > 2.8) kata(BESOK); if (t > 3.2 && !kini && !antre.length && !tamat) { tamat = true; d.s.pilih[SIMPAN] = 'selesai'; usai(); }
      }
    },
    akhir(dt) {
      const keras = suaraDialog.sisa() === null ? jepit(0.45 + 0.75 * Math.sin(kt * 17) * Math.sin(kt * 5.3), 0, 1) : suaraDialog.keras(), lari = !!n.ke;
      dia.lihat = b === 1 && ball.lepas && jarak(ball.pos, n) > 1 ? [ball.pos.x, ball.pos.y, ball.pos.z] : 'Farel'; const lihat = (q: Titik, v: Parameters<typeof titik>[1]) => (typeof q === 'string' ? titik(q, v) : v.set(...q));
      if (n.c.root.visible) dia.update(dt, kini?.[0] === 'Rangga' ? keras : -1, lihat, true, ball.pos, lari);
      const aktif = !p.riding && !p.aksi && (kini?.[0] === 'Farel' || farel.klip === 'sorak'); if (farelAktif && !aktif) p.char.usaiEkspresi(); farelAktif = aktif;
      if (aktif) { farel.lihat = 'Rangga'; farel.update(dt, kini?.[0] === 'Farel' ? keras : -1, titik, true, ball.pos, p.speed > 0.2); }
    },
    tutup() {
      if (kini) hud.gumam(null); hud.ukur(null); hud.prompt(null); n.c.usaiEkspresi(); p.char.usaiEkspresi(); Object.assign(n, { patuh: asal.patuh, laju: 1.8, lari: false, dipegang: false, ke: { x: asal.x, z: asal.z } });
    },
  };
};
