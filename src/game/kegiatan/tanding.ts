// Main bola 2 lawan 2 di separuh lapangan timur: Farel dan Rangga melawan Dafa dan satu anak lain. Dua gol, selesai.
import * as THREE from 'three';
import { Pemeran, bacaan, type Titik } from '../pemeran';
import { sfx, suaraDialog } from '../../core/audio';
import { FIELD, walkHeight, type P2 } from '../../world/layout';
import type { Pejalan } from '../pemandu';
import { GAWANG } from '../../world/lapangan';
import { BUBAR_BOLA, LETAK } from '../tokoh';
import { sandal } from './benda';
import { GOL_MENANG, BATAS_MAIN, capekMain, hasilSkor, luarLapangan, type Tim } from '../bolaAturan';
import { layar } from '../../core/setelan';
import type { Buat, Dunia, Kegiatan } from './jenis';

const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Skor yang sudah dicetak, "kita-mereka". Tersimpan, jadi yang pergi di tengah main melanjutkan dari sini. */
export const SKOR = 'anakKota.skor';
/** Garis gawang timur, dan garis gawang sandal milik Farel dan Rangga beserta separuh lebarnya, sama dengan gawang bambu. */
const GX = FIELD.x + FIELD.hw, SX = FIELD.x, LEBAR = GAWANG.lebar, /** Kiper berdiri sejauh ini di depan garisnya, dan bergeser sejauh ini dari tengah. */ DEPAN = 0.9, GESER = 2.1, CZ = FIELD.z;
const TENGAH: P2 = { x: SX + 6, z: CZ };
/** Lama tombol ditahan untuk melewati, dan lama tanpa gol sebelum itu ditawarkan (detik). */
const LEWATI = 1.1, MACET = 75;
export const KATA_TANDING: [string, string][] = [['Dafa', 'Dua gol, ya! Yang kalah beliin es!'], ['Rangga', 'Rebut, Rel! Jangan dilihatin doang!'], ['Dafa', 'Aku ngalah. Dia kan anak baru.'], ['Rangga', 'Besok main lagi. Pakai sepatu, ya.'], ['Farel', 'Gol! Gol!'], ['Rangga', 'Oper! Oper sini!']];
const [DUA, REBUT, NGALAH, BESOK, GOL, OPER] = KATA_TANDING;

export type Badan = Pejalan & { lari?: boolean; laju?: number; path?: P2[]; duduk?: number };
interface Anak { nama: string; n: Badan; m: Pemeran; kita: boolean; asal: { patuh?: boolean; laju?: number; path?: P2[] }; /** Sebelum ini habis ia belum bisa menyentuh bola lagi. */ jeda: number; /** Lama menempel ke pembawa bola. */ rebut: number }

export interface Pemain { nama: string; n: Badan }
export const tanding: Buat = (d, usai) => bertanding(d, usai);
/** `r` = main di luar cerita: timnya dari yang sedang di lapangan, bisa kalah, dan skornya tidak disimpan. */
export function bertanding(d: Dunia, usai: (hasil?: string) => void, r?: Tim<Pemain>): Kegiatan {
  const { ball, player: p, hud, input } = d;
  const [kita, mereka] = (r ? '0-0' : d.s.pilih[SKOR] ?? '0-0').split('-').map(Number), skor = { kita: kita || 0, mereka: mereka || 0 };
  const daftar: [string, boolean, Badan?][] = r ? [[r.kita.nama, true, r.kita.n], ...r.mereka.map((q): [string, boolean, Badan] => [q.nama, false, q.n])] : [['Rangga', true], ['Dafa', false], ['Anak bola', false]];
  const anak: Anak[] = daftar.flatMap(([nama, k, ada]) => { const n = ada ?? (d.orang(nama) as Badan | undefined); return n ? [{ nama, n, m: new Pemeran(nama, n.c, n), kita: k, asal: { patuh: n.patuh, laju: n.laju, path: n.path }, jeda: 0, rebut: 0 }] : []; });
  const rangga = anak[0], lawan = anak.filter((a) => !a.kita), farel = new Pemeran('Farel', p.char, null);
  for (const a of anak) { Object.assign(a.n, { patuh: true, dipegang: true, ke: undefined, duduk: undefined, path: undefined, pergi: false }); a.m.mood = 'senang'; }
  // kiper gawang sandal, supaya kedua tim sama-sama punya kiper
  const kiper = r ? r.sandal?.n : (d.orang('Kiper kecil') as Badan | undefined), kiperM = kiper && new Pemeran('Kiper kecil', kiper.c, kiper);
  let kiperPegang = 0;
  if (kiper) Object.assign(kiper, { patuh: true, dipegang: true, ke: undefined, pergi: false });
  const penonton = (r?.nonton ?? []).map((q, i) => ({ n: q.n, m: new Pemeran(q.nama, q.n.c, q.n), di: { x: SX + 9 + i * 1.6, z: CZ - FIELD.hd + 1 } })); for (const q of penonton) Object.assign(q.n, { patuh: true, dipegang: true, ke: q.di, laju: 3.4, lari: true });
  void suaraDialog.siap(KATA_TANDING.map((k) => k[1])); ball.teman = () => [rangga.n];

  // dua pasang sandal sebagai gawang
  const tiang = [-1, 1].flatMap((s) => [0, 1].map((i) => {
    const m = sandal(p.char), w = m.geometry.attributes.color, [r, g, b] = s < 0 ? [1.5, 0.6, 0.4] : [0.5, 0.9, 1.6]; if (w) for (let k = 0; k < w.count; k++) w.setXYZ(k, w.getX(k) * r, w.getY(k) * g, w.getZ(k) * b); m.scale.setScalar(1.75);
    const x = SX + (i ? 0.16 : -0.1), z = CZ + s * (LEBAR + 0.12); m.position.set(x, walkHeight(x, z) + 0.03, z + i * 0.04); m.rotation.set(0, 0.5 * s + i * 1.3, 0); d.scene.add(m); return m;
  }));

  // ---------- kalimat ----------
  const antre: [string, string][] = []; let kini: [string, string] | null = null, kt = 0, lama = 0;
  /** Di luar cerita hanya kalimat yang cocok kapan saja, dan hanya kalau orangnya ikut main. */
  const cocok = (k: [string, string]) => !r || k === GOL || ((k === REBUT || k === OPER) && rangga.nama === 'Rangga');
  const kata = (k: [string, string]) => { if (cocok(k) && kini !== k && !antre.includes(k)) antre.push(k); };
  const bicara = (dt: number) => {
    if (kini) { kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(kini[1])) + 1); if (kt >= lama) { kini = null; hud.gumam(null); } return; }
    const k = antre.shift(); if (k) { kini = k; kt = 0; lama = bacaan(k[1]); hud.gumam(k[0], k[1], 30); }
  };

  // ---------- keadaan ----------
  let babak: 'siap' | 'main' | 'gol' | 'bubar' = 'siap', t = 0, tanpaGol = 0, lengah = 0, tahan = 0, pegang = 0, pernahRebut = false, pernahPegang = 0, tamat = false, farelAktif = false, lx = ball.pos.x, golKita = true, digulir = false, bebasFarel = 0;
  /** Yang sedang membawa bola selain Farel, dan yang sedang dituju operan. */
  let kaki: Anak | null = null, tuju: Anak | null = null, ayun: { t: number; aksi: () => void } | null = null, giring = 0;
  /** Lawan makin lambat kalau lama tidak ada gol, dan sesudah mereka mencetak gol. */
  const malas = () => jepit(1 - Math.max(0, tanpaGol - 15) / 60, 0.5, 1) * (skor.mereka ? 0.85 : 1);
  let pandang: { ke: P2; t: number; yaw: number } | null = null;
  const memandang = (dt: number) => {
    const q = pandang; if (!q) return; if (Math.abs(input.yaw - q.yaw) > 0.002 || (q.t += dt) > 1.8) { pandang = null; return; }
    const a = Math.atan2(p.pos.x - q.ke.x, p.pos.z - q.ke.z) - input.yaw; input.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 2.6 * Math.min(1, q.t * 2)); q.yaw = input.yaw;
  };
  const simpan = () => { if (!r) d.s.pilih[SKOR] = `${skor.kita}-${skor.mereka}`; };
  const ganti = (b: typeof babak) => { babak = b; t = 0; };

  // ---------- gerak anak ----------
  const ke = (a: Anak, q: P2, laju: number) => { const l = jarak(a.n, q); if (l < 0.3) { a.n.ke = undefined; return true; } a.n.ke = { x: q.x, z: q.z }; a.n.laju = l < 1 ? Math.min(laju, 2) : laju; a.n.lari = a.n.laju > 2.6; return false; };
  const hadap = (a: Anak, q: P2) => { if (!a.n.ke) a.n.yaw = Math.atan2(q.x - a.n.x, q.z - a.n.z); };
  const dalam = (q: P2): P2 => ({ x: jepit(q.x, SX - 1, GX - 3), z: jepit(q.z, CZ - 14, CZ + 14) });
  /** Lawan dari `a` yang paling dekat ke satu titik. */
  const terdekat = (daftar: Anak[], q: P2) => daftar.reduce((m, a) => (jarak(a.n, q) < jarak(m.n, q) ? a : m));
  /** Jarak titik ke garis operan. */
  const lintas = (a: P2, b: P2, q: P2) => { const dx = b.x - a.x, dz = b.z - a.z, u = jepit(((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(q.x - a.x - dx * u, q.z - a.z - dz * u); };
  const ambil = (a: Anak) => { kaki = a; tuju = null; ayun = null; pegang = 0; giring = 0; for (const q of anak) q.rebut = 0; ball.giring(ball.pos.x, ball.pos.z); sfx.operBola(); }; // langsung lepas dari kaki Farel
  const lepas = () => { if (kaki) kaki.jeda = 0.8; kaki = null; ayun = null; pegang = 0; };
  /** Mengayun kaki dulu, lalu bolanya pergi. */
  const tendang = (a: Anak, aksi: () => void) => { if (!ayun) { a.m.main('tendang'); ayun = { t: 0.13, aksi: () => { lepas(); aksi(); } }; } };
  const oper = (a: Anak, q: P2, vx = 0, vz = 0, b: Anak | null = null) => tendang(a, () => { const l = jarak(ball.pos, q), v = Math.min(9.5, 2.4 + l * 1.05), T = l / v; ball.sodor({ x: q.x + vx * T * 0.8, z: q.z + vz * T * 0.8 }, v); tuju = b; });
  /** Bola didorong di depan kaki selama dibawa. */
  const bawa = (dt: number, a: Anak) => {
    const v = a.n.ke ? (a.n.laju ?? 2) : 0, lalu = giring; giring += dt * (0.5 + v * 0.42); if (v > 0.6 && Math.floor(giring) !== Math.floor(lalu)) sfx.giringBola(v);
    const y = a.n.c.root.rotation.y, s = Math.sin(y), c = Math.cos(y), l = 0.42 + Math.abs(Math.sin(giring * Math.PI)) * v * 0.05, k = 1 - Math.exp(-dt * 16), x = a.n.x + s * l + c * 0.1, z = a.n.z + c * l - s * 0.1;
    ball.giring(ball.pos.x + (x - ball.pos.x) * k, ball.pos.z + (z - ball.pos.z) * k);
    if (ayun && (ayun.t -= dt) <= 0) ayun.aksi();
  };
  /** Bola di kaki pembawanya ditempel terus sampai terebut. */
  const menempel = (dt: number, a: Anak, perlu: number) => { a.rebut = jarak(a.n, ball.pos) < 0.85 && a.jeda <= 0 ? a.rebut + dt * (jarak(a.n, ball.pos) < 0.6 ? 2 : 1) : Math.max(0, a.rebut - dt * 1.5); return a.rebut > perlu; };

  /** Teman setim menembak sendiri kalau tinggal berhadapan dengan kiper: ke sisi yang ditinggalkan kiper, kadang terlalu ke tengah atau melebar. */
  const menembak = (a: Anak) => {
    const s = ball.kiper.z > CZ ? -1 : 1, u = Math.random(), z = CZ + s * (u < 0.62 ? LEBAR - 0.45 : u < 0.84 ? 0.5 : LEBAR + 0.7);
    a.n.ke = undefined; a.n.yaw = Math.atan2(GX - a.n.x, z - a.n.z); tendang(a, () => { ball.sodor({ x: GX, z }, 12 + Math.random() * 1.5); sfx.kick(); tuju = null; penembak = a; });
  };
  const kitaBawa = (dt: number) => { // Rangga membawa bola
    const a = rangga, f = p.pos, dekat = terdekat(lawan, a.n), l = jarak(a.n, f), gawang = { x: GX, z: CZ }, lg = jarak(a.n, gawang);
    // jalannya ke gawang kosong: digiring mendekat lalu ditembak, tidak menunggu Farel
    if (!ayun && pegang > 0.5 && lg < 11 && lawan.every((q) => lintas(a.n, gawang, q.n) > 0.85)) { if (lg < 7.2 || (lg < 9 && jarak(dekat.n, a.n) < 1.6)) menembak(a); else ke(a, { x: GX - 5.5, z: a.n.z + (CZ - a.n.z) * 0.4 }, 3.6); return; }
    ke(a, dalam({ x: a.n.x + 4, z: a.n.z + (jarak(dekat.n, a.n) < 3 ? Math.sign(a.n.z - dekat.n.z || 1) * 3 : (CZ - a.n.z) * 0.2) }), 3.2);
    if (ayun || pegang < 0.7) return; const terbuka = lawan.every((q) => lintas(a.n, f, q.n) > 1);
    if (l > 2.5 && l < 20 && (terbuka || pegang > 2.6)) oper(a, f, p.vel.x, p.vel.z); else if (l <= 2.5 && pegang > 1.2) oper(a, f);
  };
  const merekaBawa = (dt: number, a: Anak) => {
    const teman = lawan.find((q) => q !== a), f = p.pos, dekat = jarak(f, a.n) < jarak(rangga.n, a.n) ? f : rangga.n, lg = jarak(a.n, { x: SX, z: CZ }), sisi = Math.sign(a.n.z - dekat.z || 1);
    const hindar = jarak(dekat, a.n) < 3 && dekat.x < a.n.x + 0.5 ? sisi * 2.6 : (CZ - a.n.z) * 0.25; ke(a, dalam({ x: Math.max(SX + 4.5, a.n.x - 4), z: a.n.z + hindar }), 2.9 * malas());
    if (ayun || pegang < 1) return;
    if (lg < 8.5 && pegang > 1.4) { // sesudah satu gol, tendangan mereka selalu melebar
      const s = Math.random() < 0.5 ? -1 : 1, z = CZ + ((r ? Math.random() < (kiper ? 0.2 : 0.45) : skor.mereka) ? s * (LEBAR + 0.6 + Math.random()) : (Math.random() - 0.5) * 2 * (LEBAR - 0.4)); a.n.yaw = Math.atan2(SX - a.n.x, z - a.n.z); tendang(a, () => { ball.sodor({ x: SX, z }, 9.2 + Math.random() * 1.3); sfx.kick(); tuju = null; });
    } else if (teman && pegang > 3.2 && jarak(teman.n, a.n) > 3 && lintas(a.n, teman.n, f) > 1.1 && lintas(a.n, teman.n, rangga.n) > 1.1) oper(a, teman.n, 0, 0, teman);
  };
  /** Mengejar bola lepas, dengan sedikit membaca arahnya. */
  const kejar = (a: Anak, laju: number) => ke(a, { x: ball.pos.x + ball.vel.x * 0.3, z: ball.pos.z + ball.vel.z * 0.3 }, laju);

  const bermain = (dt: number) => {
    const f = p.pos, b = ball.pos, farelPunya = ball.dikuasai, keluar = ball.diluar > 0.4 || !!ball.jala; tanpaGol += dt; ball.gesit = 1.35 * malas();
    if (farelPunya || (kaki && kaki !== penembak)) penembak = null;
    if (farelPunya) { if (kaki) lepas(); tuju = null; pernahPegang += dt; bebasFarel += dt; lengah = 0; } else bebasFarel = 0;
    // tidak ada yang mengambilkan bola keluar selagi penjaga gawangnya ikut bermain: yang terdekat mengejarnya sendiri
    const pemungut = r && !r.timur && ball.diluar > 1.2 && ball.lepas && !ball.jala ? terdekat(anak, b) : null; if (pemungut && jarak(pemungut.n, b) < 0.8 && b.y < 1.1) ambil(pemungut);
    // merebut dan menerima bola
    if (kaki) {
      pegang += dt; const k: Anak = kaki; bawa(dt, k);
      if (kaki === k) {
        if (!k.kita) {
          if (!pernahRebut && pegang > 0.8) { pernahRebut = true; hud.toast('Dekati lawan untuk merebut bolanya', 3); }
          lengah += dt; if (lengah > 6) { lengah = -8; kata(REBUT); }
          rebutFarel = jarak(f, b) < 0.95 && !p.riding && !p.aksi && pegang > 0.5 ? rebutFarel + dt : 0;
          if (rebutFarel > 0.22) { lepas(); k.jeda = 1.6; ball.rebut(); rebutFarel = 0; } else if (menempel(dt, rangga, 2.2)) { k.jeda = 1.4; ambil(rangga); }
        } else for (const a of lawan) if (menempel(dt, a, 1.8 / malas())) { k.jeda = 1; ambil(a); break; }
      }
    } else if (ball.lepas && !keluar && b.y < 1.1) {
      const v = Math.hypot(ball.vel.x, ball.vel.z); for (const a of anak) if (a.jeda <= 0 && jarak(a.n, b) < (tuju === a ? 0.95 : 0.7) && v < (a.kita ? 13 : 9)) { ambil(a); break; }
    } else if (farelPunya && bebasFarel > 1.4) for (const a of lawan) if (menempel(dt, a, (p.speed > 4.5 ? 0.22 : 0.9) / malas() ** 2)) { ambil(a); break; } // sambil lari bolanya lebih gampang direbut
    // ke mana masing-masing berlari
    const punya: Anak | null = kaki, L = malas();
    if (punya === rangga) kitaBawa(dt); else if (punya) merekaBawa(dt, punya);
    const bebas = !punya && !farelPunya;
    if (punya !== rangga) {
      if (pemungut === rangga) kejar(rangga, 4.4); else if (bebas && !keluar && (tuju === rangga || b.x < SX || jarak(rangga.n, b) < jarak(f, b) - 1.5)) kejar(rangga, 4.4);
      else if (farelPunya || keluar || bebas) { // mencari tempat kosong di depan, di sisi yang berlawanan
        const s = f.z > CZ ? -1 : 1, q = dalam({ x: Math.min(f.x + 5, GX - 6), z: CZ + s * 5 }); for (const a of lawan) if (jarak(a.n, q) < 2) q.z += s * 2; ke(rangga, q, 4);
        if (farelPunya && bebasFarel > 7 && jarak(rangga.n, f) > 4) { bebasFarel = 1.5; kata(OPER); rangga.m.main('lambai'); }
      } else ke(rangga, dalam({ x: b.x - 1.6, z: b.z + (CZ - b.z) * 0.15 }), jarak(rangga.n, b) < jarak(f, b) ? 3.4 : 2.6);
    }
    const tekan = terdekat(lawan, b);
    for (const a of lawan) if (a !== punya) {
      if (a === pemungut) { kejar(a, 4.4); continue; }
      if (keluar) { ke(a, dalam({ x: GX - 9, z: CZ + (a === lawan[0] ? -3 : 3) }), 3); continue; }
      if (punya && !punya.kita) { ke(a, dalam({ x: punya.n.x - 1, z: CZ + (punya.n.z > CZ ? -4.5 : 4.5) }), 3 * L); continue; } // membuka ruang untuk temannya
      if (a === tuju || (a === tekan && b.x > SX)) { if (bebas) kejar(a, 3.9 * L); else { const l = jarak(b, { x: GX, z: CZ }) || 1; ke(a, { x: b.x + ((GX - b.x) / l) * 0.45, z: b.z + ((CZ - b.z) / l) * 0.45 }, 4.7 * L); } }
      else if (farelPunya) { const l = jarak(b, { x: GX, z: CZ }) || 1, u = Math.min(5, l * 0.45); ke(a, { x: b.x + ((GX - b.x) / l) * u, z: b.z + ((CZ - b.z) / l) * u }, 4.6 * L); } // yang satunya menutup jalan ke gawang
      else { const q = punya === rangga ? f : rangga.n; ke(a, dalam({ x: Math.max((q.x + GX) / 2, b.x + 3), z: (q.z + CZ) / 2 }), 3 * L); }
    }
    // gawang sandal: bola melewati garisnya di antara kedua sandal
    if (!farelPunya && kaki !== rangga && lx > SX && b.x <= SX && Math.abs(b.z - CZ) < LEBAR && b.y < GAWANG.tinggi && (r || !skor.mereka)) { skor.mereka++; simpan(); golKita = false; sfx.fail(); hud.toast(`Kebobolan! ${skor.kita} - ${skor.mereka}`); if (kaki) lepas(); ball.vel.multiplyScalar(0.4); lawan[0].m.main('sorak'); ganti('gol'); }
  };
  let rebutFarel = 0, penembak: Anak | null = null;

  const jagaGawang = (dt: number) => {
    if (!kiper || !kiperM) return; const b = ball.pos, KX = SX + DEPAN, datang = ball.lepas && ball.vel.x < -2 && b.x > KX,
      // ditendang: ke titik lewatnya bola. Belum: berdiri di antara bola dan tengah gawang, supaya kedua sisinya terjaga
      arah = datang ? b.z + (ball.vel.z / -ball.vel.x) * (b.x - KX) : CZ + (b.z - CZ) * jepit((DEPAN * 1.4) / Math.max(DEPAN, b.x - SX), 0, 1), q = { x: KX, z: CZ + jepit(arah - CZ, -GESER, GESER) }, l = jarak(kiper, q), jaga = Math.abs(kiper.x - q.x) < 0.3; ball.kiperLain = jaga && kiper.c.root.visible ? kiper : null;
    kiper.mundur = jaga; kiper.lari = !jaga; kiper.laju = !jaga ? 3.8 : datang ? 2.4 : 1.75; kiper.ke = l > 0.12 ? q : undefined; if (jaga) kiper.yaw = Math.PI / 2;
    // bola pelan, atau yang digiring lawan terlalu dekat, disergap lalu dioper ke Farel
    const v = Math.hypot(ball.vel.x, ball.vel.z); kiperPegang = babak === 'main' && (kaki ? !kaki.kita : ball.lepas && !ball.dikuasai) && v < 3.5 && b.y < 0.8 && jarak(kiper, b) < 0.95 ? kiperPegang + dt : 0;
    if (kiperPegang > 0.35) { kiperPegang = 0; if (kaki) lepas(); tuju = null; for (const a of lawan) a.jeda = Math.max(a.jeda, 0.7); kiperM.main('tendang'); ball.sodor(p.pos, Math.min(9.5, 3 + jarak(b, p.pos) * 1.05)); }
  };

  const bersiap = (dt: number) => {
    lawan.forEach((a, i) => { ke(a, { x: SX + 12 + i * 3, z: CZ + (i ? 4 : -3) }, 3.8); hadap(a, p.pos); });
    if (ball.dikuasai) { ke(rangga, { x: TENGAH.x + 2, z: CZ + 4 }, 4); hadap(rangga, p.pos); if (kaki) lepas(); if (p.pos.x > SX + 1 && (t > 5 || lawan.every((a) => !a.n.ke))) ganti('main'); return; }
    if (kaki === rangga) {
      pegang += dt; bawa(dt, rangga); if (!kaki) return ganti('main');
      const sampai = ke(rangga, TENGAH, 3.8); hadap(rangga, p.pos); if (sampai && jarak(p.pos, rangga.n) < 9 && p.pos.x > SX - 3 && !ayun) oper(rangga, p.pos, p.vel.x, p.vel.z);
    } else if (ball.lepas && !ball.jala && !ball.diluar) { if (rangga.jeda <= 0 && jarak(rangga.n, ball.pos) < 0.8 && ball.pos.y < 1.1) ambil(rangga); else kejar(rangga, 4.6); }
    else { ke(rangga, TENGAH, 3.8); hadap(rangga, p.pos); }
  };

  const bubarBebas = () => {
    const h = hasilSkor(skor.kita, skor.mereka), tuntas = Math.max(skor.kita, skor.mereka) >= GOL_MENANG, papan = `${skor.kita} - ${skor.mereka}`; if (h !== 'seri' && tuntas) (h === 'menang' ? sfx.win : sfx.fail)();
    hud.toast(!tuntas ? `Udah sore, bubar dulu. Skornya ${papan}` : h === 'menang' ? `Menang ${papan}!` : `Kalah ${papan}. Main lagi, yuk!`, 3.4);
    for (const a of anak) { a.m.mood = h !== 'seri' && a.kita !== (h === 'menang') ? 'biasa' : 'senang'; a.m.main(a.m.mood === 'senang' && h !== 'seri' ? 'sorak' : null); }
  };
  const mulaiBubar = () => { ganti('bubar'); if (kaki) lepas(); ball.teman = () => []; if (r) return bubarBebas(); if (skor.kita >= 2) kata(NGALAH); kata(BESOK); for (const a of anak) a.m.main(null); };
  if (Math.max(Math.abs(ball.pos.x - FIELD.x) - FIELD.hw, Math.abs(ball.pos.z - CZ) - FIELD.hd) > 6 || (ball.diluar > 0 && jarak(ball.pos, p.pos) > 30)) ball.taruh(TENGAH.x, TENGAH.z);
  if (skor.kita >= 2 || d.s.hour >= BUBAR_BOLA) mulaiBubar(); else { kata(DUA); if (r) hud.toast('2 lawan 2. Dua gol duluan menang! Mau berhenti? Keluar lapangan saja', 4.5); pandang = { ke: { x: GX, z: CZ }, t: 0, yaw: input.yaw }; }

  return {
    bebas: true,
    get bola() {
      const lewat = !r && tanpaGol > MACET && babak === 'main' && !ball.dikuasai;
      return { boleh: babak === 'main', label: lewat ? 'Tahan: lewati pertandingan' : babak !== 'main' ? null : /* di HP tulisan ini tombolnya, jadi tidak pernah hilang selama main */ layar.sentuh || (ball.dikuasai && pernahPegang < 9) ? 'Ketuk: oper. Tahan lalu lepas: tendang' : null };
    },
    gol() {
      if (babak === 'bubar' || babak === 'gol') return; if (ball.jala < 0) return false;
      skor.kita++; simpan(); golKita = true; digulir = false; if (kaki) lepas(); kata(GOL); rangga.m.main('sorak'); farel.main('sorak'); farel.mood = 'senang'; for (const a of lawan) a.m.mood = 'kesal'; hud.toast(`GOOOL${penembak ? ` ${penembak.nama.toUpperCase()}` : ''}! ${skor.kita} - ${skor.mereka}`); penembak = null; ganti('gol'); return false;
    },
    update(dt) {
      t += dt; bicara(dt); memandang(dt); for (const a of anak) a.jeda -= dt;
      if (d.s.hour >= BUBAR_BOLA && babak !== 'bubar' && babak !== 'gol') mulaiBubar();
      if (r && babak !== 'bubar' && luarLapangan(p.pos) > BATAS_MAIN) { hud.toast('Kamu berhenti main', 2.4); return d.batal(); }
      if (babak !== 'bubar' && Math.max(Math.abs(p.pos.x - FIELD.x) - FIELD.hw, Math.abs(p.pos.z - CZ) - FIELD.hd) > 14) return d.batal(); // skornya tersimpan, mainnya dilanjutkan nanti
      if (babak === 'main') {
        const bisa = !r && tanpaGol > MACET && !ball.dikuasai && input.held('interaksi') && (tahan > 0 || input.hit('interaksi')); if (tahan && !bisa) hud.ukur(null); tahan = bisa ? tahan + dt : 0;
        if (tahan > 0.3) hud.ukur(jepit((tahan - 0.3) / (LEWATI - 0.3), 0, 1), 'Lewati', true); if (tahan > LEWATI) { tahan = 0; hud.ukur(null); mulaiBubar(); }
      }
      if (babak !== 'bubar') jagaGawang(dt); else if (kiper) { kiper.ke = undefined; ball.kiperLain = null; }
      if (babak === 'siap') bersiap(dt);
      else if (babak === 'main') bermain(dt);
      else if (babak === 'gol') {
        tanpaGol = 0; lengah = 0; for (const a of anak) { if ((a.kita === golKita && t < 2) || (a === rangga && !golKita)) a.n.ke = undefined; else ke(a, a === lawan[0] ? { x: GX - 12, z: CZ } : a.kita ? { x: GX - 17, z: CZ + 5 } : { x: GX - 10, z: CZ + 5 }, 2.6); hadap(a, p.pos); }
        if (t > 2.2) { for (const a of [...anak.map((q) => q.m), farel]) if (a.klip === 'sorak') a.main(null); if (golKita ? skor.kita >= 2 : r && skor.mereka >= GOL_MENANG) return mulaiBubar(); }
        if (golKita && t > 2.3 && !digulir) { digulir = true; ball.gulir(ball.pos, { x: GX - 11.4, z: CZ }, 1.7); }
        if (t > (golKita ? 4.2 : 2.4)) { for (const a of lawan) a.m.mood = 'senang'; rebutFarel = 0; ganti('main'); if (golKita && !ball.dikuasai && jarak(lawan[0].n, ball.pos) < 2.5) { ambil(lawan[0]); pegang = -1; } else if (!golKita) tuju = rangga; }
      } else {
        anak.forEach((a, i) => { const y = Math.atan2(TENGAH.x - p.pos.x, 0.01) + (i - 1) * 0.8, r = i === 2 ? 3 : 1.9, q = { x: p.pos.x + Math.sin(y) * r, z: p.pos.z + Math.cos(y) * r }; if (t < 3.5 && jarak(a.n, p.pos) > r + 0.5) ke(a, q, 3.6); else a.n.ke = undefined; hadap(a, p.pos); });
        if (t > (r ? 2.2 : 1) && !kini && !antre.length && !tamat) { tamat = true; if (r) capekMain(d.s); usai(r && hasilSkor(skor.kita, skor.mereka)); }
        return;
      }
      // anak-anak tidak saling tembus
      for (let i = 0; i < anak.length; i++) for (let j = i + 1; j < anak.length; j++) { const a = anak[i].n, b = anak[j].n, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 0.6 && l > 1e-3) { const k = (0.6 - l) / 2 / l; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
      lx = ball.pos.x;
    },
    akhir(dt) {
      const keras = suaraDialog.sisa() === null ? jepit(0.45 + 0.75 * Math.sin(kt * 17) * Math.sin(kt * 5.3), 0, 1) : suaraDialog.keras(), lihat = (q: Titik, v: THREE.Vector3) => (typeof q === 'string' ? p.char.kepala(v) : v.set(...q));
      for (const a of anak) { a.m.lihat = babak === 'main' && kaki !== a ? [ball.pos.x, ball.pos.y, ball.pos.z] : babak === 'main' ? null : 'Farel'; if (a.n.c.root.visible) a.m.update(dt, kini?.[0] === a.nama ? keras : -1, lihat, true, ball.pos, !!a.n.ke); }
      if (kiper && kiperM) { kiperM.lihat = [ball.pos.x, ball.pos.y, ball.pos.z]; if (kiper.c.root.visible) kiperM.update(dt, -1, lihat, true, ball.pos, !!kiper.ke); }
      for (const q of penonton) { q.m.lihat = [ball.pos.x, ball.pos.y, ball.pos.z]; q.m.mood = 'senang'; if (babak === 'gol' && !q.m.klip) q.m.main('sorak'); else if (babak !== 'gol' && q.m.klip === 'sorak') q.m.main(null); if (q.n.c.root.visible) q.m.update(dt, -1, lihat, true, ball.pos, !!q.n.ke); }
      const aktif = !p.riding && !p.aksi && (kini?.[0] === 'Farel' || farel.klip === 'sorak'); if (farelAktif && !aktif) p.char.usaiEkspresi(); farelAktif = aktif;
      if (aktif) { farel.lihat = [rangga.n.x, 1.1, rangga.n.z]; farel.update(dt, kini?.[0] === 'Farel' ? keras : -1, lihat, true, ball.pos, p.speed > 0.2); }
    },
    tutup() {
      if (kini) hud.gumam(null); hud.ukur(null); hud.prompt(null); p.char.usaiEkspresi(); ball.teman = () => []; ball.kiperLain = null; ball.gesit = 1; if (kaki) lepas();
      for (const m of tiang) { m.removeFromParent(); m.geometry.dispose(); }
      if (kiper) { kiper.c.usaiEkspresi(); Object.assign(kiper, { patuh: false, dipegang: false, mundur: false, lari: false, laju: 1.6, ke: { x: LETAK.kiperKecil.x, z: LETAK.kiperKecil.z } }); if (r) Object.assign(kiper, { laju: undefined, ke: undefined }); }
      for (const { n } of penonton) { n.c.usaiEkspresi(); Object.assign(n, { patuh: false, dipegang: false, lari: false, laju: undefined, ke: undefined }); }
      for (const a of anak) { a.n.c.usaiEkspresi(); Object.assign(a.n, { patuh: a.asal.patuh, laju: a.asal.laju, path: a.asal.path, lari: false, dipegang: false, ke: undefined }); }
    },
  };
}
