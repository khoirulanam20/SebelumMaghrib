import * as THREE from 'three';
import '../../ui/warung.css';
import { mainkan, sfx, suaraDialog } from '../../core/audio';
import { layar, tulisanTombol } from '../../core/setelan';
import type { Look } from '../../actors/character';
import { RUPA_GILIRAN } from '../../actors/wargaGiliran';
import { WARGA } from '../../actors/warga';
import { PLACES, TEMPAT, diTapak, type P2 } from '../../world/layout';
import { DUDUK_MBAH, GANTUNGAN, TALI_KRESEK, bentukKresek, gembung } from '../../world/isiWarung';
import { el } from '../../ui/elemen';
import { kenal, kenalan, sebutan } from '../kenalan';
import { ANTRE, kelebihan } from '../lakonHari2';
import { Pemeran, bacaan } from '../pemeran';
import { pegangBenda, type Cara } from '../../actors/pegangBenda';
import { MENIT_PER_DETIK, rupiah } from '../state';
import { geser, tindakan } from '../timbangan';
import { TETANGGA_LAMA } from '../warga';
import { BARANG, DILAYANI, NAMA_BARANG, PECAHAN, daftar, masukkan, mulaiJaga, pecah, periksaKresek, selesaiJaga, selisih, sesuaikan, stok, susunGiliran, terjual, ucapan, type CatatanJaga, type DiKresek, type NamaBarang, type Pesanan } from '../warungAturan';
import { LETAK } from '../tokoh';
import { koinHalus, koinMelati, uangHalus } from '../../world/bendaHalus';
import { DAGANGAN, bersihkan, kotak, rakit, silinder } from './benda';
import type { Buat, Dunia, Orang } from './jenis';

// Jaga warung dari mata Farel: dengar pesanannya, ambil barangnya, masukkan ke kresek, terima uangnya, dan hitung kembaliannya. Satu tombol untuk semuanya.
// Kaki dan arah badan pembeli hanya digerakkan game (lewat `ke` dan `yaw`); di sini hanya tangan, wajah, dan benda yang dibawanya.

type V3 = [u: number, y: number, v: number];
const W = TEMPAT.warung, DEPAN = PLACES.warung, dw = (u: number, v: number) => diTapak(W, u, v), titik = ([u, y, v]: V3, ke: THREE.Vector3) => { const q = dw(u, v); return ke.set(q.x, y, q.z); };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), halus = (t: number) => { const k = batas(t, 0, 1); return k * k * (3 - 2 * k); };
/** Tempat berdiri Farel, kresek yang sedang diisi, kaleng uang, dan uang yang dijajarkan saat menghitung kembalian. */
const BERDIRI = dw(0.6, 0.35), KRESEK: V3 = [0.5, 1.117, 0.9], KALENG: V3 = [0.02, 1.117, 0.9], JAJAR = (i: number): V3 => [0.2 + i * 0.165, 1.14, 0.88];
const SLOT = [dw(0.62, 1.8), dw(1.34, 1.98)];
/** Pembeli datang dari samping kanan warung dan pulang ke samping kiri. Kedua ujungnya tertutup dinding warung dari mata Farel, jadi muncul dan hilangnya tidak pernah terlihat. `LUAR` = terus menyusuri jalan, kalau Farel sudah keluar dari warung. */
const DATANG = [dw(5.4, 0.8), dw(4.6, 3.3), dw(1.3, 3.3)], PULANG = [dw(-1.2, 3.6), dw(-5.8, 4.5), dw(-6.6, 1)], LUAR = dw(-16, 5.4);
/** Lanjut ke titik berikutnya sebelum benar-benar sampai, supaya langkahnya tidak tersendat. */
const susuri = (o: Orang, rute: P2[]) => { if (rute.length && (!o.ke || Math.hypot(o.ke.x - o.x, o.ke.z - o.z) < 0.3)) o.ke = rute.shift(); };
const LOOK: Record<string, Look> = {
  Suroso: WARGA.pakrt, Slamet: WARGA.bapak, Narti: WARGA.ibuPasar, Azka: WARGA.anakKecil,
  Wartini: RUPA_GILIRAN.Wartini, Endang: RUPA_GILIRAN.Endang, Yayuk: { ...WARGA.ibuPasar, shirt: 0xb8506a, veil: 0x5a3040, skirtColor: 0xd89aa8 },
  Bambang: RUPA_GILIRAN.Bambang, Kosim: { ...WARGA.pakDe, shirt: 0xdfe8dc, pants: 0x5f7a6a }, Nanda: RUPA_GILIRAN.Nanda,
};
const SABAR = 110; // detik sebelum pembeli pulang

type Tahap = 'datang' | 'tunggu' | 'uang' | 'kembali' | 'pergi';
interface Tamu { q: Pesanan; o: Orang; /** Titik yang belum dilewati. */ rute: P2[]; m: Pemeran; kunci: string; nama: string; slot: number; tahap: Tahap; ditanya: boolean; bersih: boolean; sabar: number; bawa: THREE.Object3D | null; uang: THREE.Object3D | null; asli: Orang | undefined; /** Hanya di misi. */ i: number }
interface Sasaran { di: THREE.Vector3; r: number; label: string | null; /** Tulisan kecil di bawah titik bidik. */ catatan?: string; barang?: NamaBarang; aksi?: () => void }
interface Lempar { m: THREE.Object3D; t: number; lama: number; /** Dibawa tangan kiri Farel, bukan melayang sendiri. */ tangan: boolean; dari: THREE.Vector3; ke: (v: THREE.Vector3) => THREE.Vector3; usai?: () => void }

const bentukUang = (n: number) => (n === 50 ? koinHalus(0.024, 0xc4c9ce) : n === 100 ? koinHalus(0.031, 0xd8b45c) : n === 500 ? koinMelati(0.034) : n === 1000 ? DAGANGAN.seribu() : uangHalus([5000]));
const lembaran = (n: number) => { const g = new THREE.Group(), p = pecah(n).slice(0, 6), kertas = p.filter((k) => k > 500), logam = p.filter((k) => k <= 500); if (kertas.length) g.add(uangHalus(...kertas.map((k, i): [number, number] => [k, (i - (kertas.length - 1) / 2) * 0.22]))); logam.forEach((k, i) => { const m = bentukUang(k); if (kertas.length) { m.rotation.x = Math.PI / 2; m.position.set(-0.02 + i * 0.02, 0.012 + i * 0.006, 0.0035 + i * 0.0032); } else m.position.set(i * 0.025, 0, 0.004 + i * 0.003); g.add(m); }); g.userData.kertas = !!kertas.length; return g; };
const buangUang = (g: THREE.Object3D | null) => { if (!g) return; g.removeFromParent(); g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); };
const kalengUang = () => rakit([[silinder(0.095, 0.095, 0.13, 0, 0.065, 0, 20), 0xc8322a], [silinder(0.097, 0.097, 0.045, 0, 0.065, 0, 20), 0xf3e4c0], [silinder(0.086, 0.086, 0.004, 0, 0.13, 0, 20), 0x3a2418], [kotak(0.09, 0.05, 0.004, 0.01, 0.135, 0.01).rotateX(0.3), 0x4f9a63], [kotak(0.08, 0.05, 0.004, -0.02, 0.13, -0.02).rotateX(-0.25), 0x4a7db5]]);
/** Tangan Farel dari matanya sendiri: jari dan jempolnya melingkari benda setebal `r` di titik nolnya. */
const tanganFarel = (r: number, panjang = 0.3) => {
  const R = r + 0.0095, isi: [THREE.BufferGeometry, number][] = [], ruas = (a: THREE.Vector3, b: THREE.Vector3, t: number, w = 0xf0ae7c) => { const d = b.clone().sub(a), g = new THREE.CapsuleGeometry(t, d.length(), 4, 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const c = a.clone().add(b).multiplyScalar(0.5); isi.push([g.translate(c.x, c.y, c.z), w]); };
  const di = (a: number, y: number) => new THREE.Vector3(R * Math.cos(a), y, -R * Math.sin(a)), jari = (y: number, l: number, t: number, arah: number, naik: number) => { const u = Math.min(3, l / R) * arah; for (let i = 0; i < 3; i++) ruas(di((u * i) / 3 + 0.15 * arah, y + naik * (i / 3)), di((u * (i + 1)) / 3 + 0.15 * arah, y + naik * ((i + 1) / 3)), t); };
  [[0.004, 0.068], [-0.015, 0.074], [-0.034, 0.07], [-0.052, 0.056]].forEach(([y, l]) => jari(y, l, 0.0092, 1, 0)); jari(-0.02, 0.05, 0.0108, -1, 0.026);
  isi.push([new THREE.SphereGeometry(1, 16, 12).scale(0.021, 0.041, 0.034).translate(R + 0.011, -0.026, 0.002), 0xf0ae7c]);
  const W0 = new THREE.Vector3(R + 0.016, -0.058, 0.016), W1 = W0.clone().add(new THREE.Vector3(0.07, -0.13, 0.26).setLength(panjang)); ruas(W0, W1, 0.023);
  return rakit(isi);
};
/** Uang yang disodorkan menghadap ke Farel, bukan sisi tipisnya. */
const SODOR: Cara = { tegak: 0.6, jari: 1, putar: 0.35, di: [0, -0.02, 0] };
/** Kresek digantung dari lehernya, jadi jarinya menutup di pegangannya. */
const leher = (m: THREE.Object3D) => (TALI_KRESEK - 0.012) * (m.children[0]?.scale.y ?? 1), jinjingan = (m: THREE.Object3D): Cara => ({ tegak: 1, jari: 1, di: [0, leher(m), 0], ayun: 0.05 });

function buat(d: Dunia, misi: boolean, usai: (hasil?: string) => void) {
  const { s, hud, input, player: p, scene } = d, isi = d.warung; if (p.riding) p.toggleBike();
  if (!misi) mulaiJaga(s);
  const sapaan = (t: Tamu) => (t.q.siapa.jenis === 'anak' ? 'Bang' : t.q.siapa.jenis === 'ibu' ? 'Nak' : 'Le');
  const jadwal: Pesanan[] = misi ? ANTRE.map((q, i): Pesanan => ({ siapa: { nama: ['Azka', 'Slamet', 'Narti'][i], jenis: (['anak', 'bapak', 'ibu'] as const)[i], biasa: [], kadang: [] }, isi: [{ permen: 3 }, { kopi: 2 }, { gula: 1 }][i], harga: q.harga, uang: q.uang })) : susunGiliran(s.jaga, Math.random);
  const catat: CatatanJaga = { dijadwalkan: jadwal.length, dilayani: 0, benar: 0, rugi: 0 }, penuh = Object.fromEntries(NAMA_BARANG.map((n) => [n, stok(s, n)])) as Record<NamaBarang, number>;
  const sisa = (n: NamaBarang) => penuh[n] - (isi.diambil[n] ?? 0);

  // ---------- keadaan ----------
  let main = true, tamat = 0, t = 0, jeda = 0.8, ke = 0, tangan: { n: NamaBarang; rusak: boolean; m: THREE.Object3D } | null = null, uang: { t: Tamu; m: THREE.Object3D } | null = null, kembali: number[] = [], sasaran: Sasaran | null = null, naik = 0, kirim: THREE.Object3D | null = null, tadiTanya = false;
  let kresek: { isi: DiKresek[]; m: THREE.Object3D; kantong: THREE.Mesh; b: THREE.Object3D[] } | null = null; const tamu: Tamu[] = []; let terbang: Lempar[] = [];
  const lengan = new THREE.Group(), jepit = tanganFarel(0.004), cekal = tanganFarel(0.036), kiri = new THREE.Group(), kaleng = kalengUang(), pecahan = PECAHAN.map((n) => bentukUang(n)), genggam = new THREE.Group(); lengan.add(genggam, jepit, cekal); { const m = tanganFarel(0.006, 0.9); m.scale.x = -1; kiri.add(m); } kiri.visible = false; scene.add(lengan, kiri, kaleng, ...pecahan);
  titik(KALENG, kaleng.position); kaleng.rotation.y = W.rot; pecahan.forEach((m, i) => { titik(JAJAR(i), m.position); m.rotation.set(i < 3 ? 0.5 : -0.75, W.rot + (i < 3 ? 0 : Math.PI), 0, 'YXZ'); m.scale.setScalar(1.25); });
  const layarnya = el('section'), bidik = el('i'), catatan = el('p'), langkah = el('b'); layarnya.id = 'jaga'; layarnya.append(bidik, catatan, langkah); document.body.append(layarnya);
  p.teleport(BERDIRI.x, BERDIRI.z); p.kendali = () => {}; p.yaw = W.rot; p.char.root.visible = false; input.yaw = W.rot + Math.PI; input.pitch = 0.24;
  const mbah = misi ? undefined : d.orang('Mbah'), mMbah = mbah ? new Pemeran('Mbah', mbah.c, mbah) : null, duduk = mbah as (Orang & { duduk?: number }) | undefined;
  if (duduk) Object.assign(duduk, { ...dw(DUDUK_MBAH.u, DUDUK_MBAH.v), yaw: W.rot + 0.5, duduk: DUDUK_MBAH.tinggi, ke: undefined, dipegang: true, patuh: true }); // pindah sekali saja, bersamaan dengan kameranya: kalau berjalan, ia terdorong keluar oleh dinding warung

  // ---------- suara ----------
  const antrean: { siapa: string; teks: string; t: number; m: Pemeran | null }[] = []; let bicara: (typeof antrean)[number] | null = null;
  const kata = (siapa: string, teks: string, m: Pemeran | null = null, segera = false) => { if (segera) { antrean.length = 0; bicara = null; } antrean.push({ siapa, teks, t: bacaan(teks) + 0.5, m }); };
  const bilang = (o: Tamu, teks: string, segera = true) => kata(o.nama, teks, o.m, segera), aku = (teks: string, segera = true) => kata(s.aku.nama, teks, null, segera);
  const ucapkan = (dt: number) => {
    if (bicara && (bicara.t -= dt) <= 0 && !(suaraDialog.sisa() ?? 0)) bicara = null;
    if (!bicara && antrean.length) { bicara = antrean.shift()!; hud.gumam(bicara.siapa, bicara.teks, bicara.t + 1.4); }
  };

  // ---------- benda ----------
  const LENGAN_KIRI = new THREE.Vector3(-0.07, -0.13, 0.26).normalize(), balik = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), arah = new THREE.Vector3(), mata = new THREE.Vector3();
  const lempar = (m: THREE.Object3D, dari: THREE.Vector3, keMana: Lempar['ke'], sudah?: () => void, tangan = false) => { m.removeFromParent(); scene.add(m); m.position.copy(dari); m.scale.setScalar(1); terbang.push({ m, t: tangan ? -0.45 : 0, lama: tangan ? 0.6 : 0.3, tangan, dari: dari.clone(), ke: keMana, usai: sudah }); };
  const diTangan = (v: THREE.Vector3) => genggam.getWorldPosition(v);
  const pegang = (n: NamaBarang, rusak: boolean, dari: THREE.Vector3) => { const m = isi.barang(n); tangan = { n, rusak, m }; lempar(m, dari, diTangan, () => { if (tangan?.m !== m) return; genggam.add(m); m.position.set(0, -0.03, 0); m.rotation.set(0, 0, 0); }); };
  const lepas = () => { const q = tangan!; tangan = null; terbang = terbang.filter((o) => o.m !== q.m); q.m.getWorldPosition(A); return q; };
  const ambil = (n: NamaBarang) => { isi.titik(n, A); isi.diambil[n] = (isi.diambil[n] ?? 0) + 1; mainkan('klik', { vol: 0.4, laju: 1.3 }); pegang(n, false, A.clone()); };
  /** Yang utuh kembali ke rak; yang rusak dibuang dan dihitung hilang. */
  const kembalikan = () => { const q = lepas(), dari = A.clone(); isi.titik(q.n, B); const akhir = B.clone(); lempar(q.m, dari, (v) => v.copy(akhir), () => q.m.removeFromParent()); isi.diambil[q.n]!--; if (q.rusak) { terjual(s, q.n); penuh[q.n]--; } mainkan('klik', { vol: 0.35, laju: 0.9 }); };
  const susunKresek = () => { const k = kresek!, g = gembung(k.isi.length); k.kantong.scale.set(g.xz, g.y, g.xz); k.b.forEach((m, i) => { const a = i * 2.4, r = i ? 0.05 : 0; m.position.set(Math.cos(a) * r * g.xz, 0.012 + Math.floor(i / 3) * 0.075, Math.sin(a) * r * 0.7); m.rotation.set(0, i * 0.9, k.isi[i].rusak ? 1.2 : (i % 3) * 0.12 - 0.12); m.scale.set(0.82, k.isi[i].rusak ? 0.45 : 0.82, 0.82); }); };
  const bukaKresek = () => { const g = new THREE.Group(), kantong = bentukKresek(); g.add(kantong); kresek = { isi: [], m: g, kantong, b: [] }; g.rotation.y = W.rot; titik(GANTUNGAN, A); lempar(g, A.clone(), (v) => titik(KRESEK, v), undefined, true); susunKresek(); sfx.kertas(); };
  const keKresek = () => {
    const k = kresek!, q = lepas(), lama = k.isi, dari = A.clone(); k.isi = masukkan(lama, q.n); if (q.rusak) k.isi[k.isi.length - 1].rusak = true;
    const pecahBaru = lama.filter((o, i) => !o.rusak && k.isi[i].rusak); if (pecahBaru.length) { catat.rugi += misi ? 0 : pecahBaru.reduce((a, o) => a + BARANG[o.n].harga, 0); sfx.fail(); aku(`Aduh, ${BARANG[pecahBaru[0].n].nama.toLowerCase()}nya ketindihan!`); }
    lempar(q.m, dari, (v) => titik([KRESEK[0], KRESEK[1] + 0.16, KRESEK[2]], v), () => { if (kresek !== k) return q.m.removeFromParent(); k.m.add(q.m); susunKresek(); }); k.b.push(q.m); sfx.kertas();
  };
  const dariKresek = () => { const k = kresek!, q = k.isi.pop()!, m = k.b.pop()!; terbang = terbang.filter((o) => o.m !== m); m.removeFromParent(); titik([KRESEK[0], KRESEK[1] + 0.2, KRESEK[2]], A); pegang(q.n, !!q.rusak, A.clone()); susunKresek(); sfx.kertas(); };

  // ---------- pembeli ----------
  const NAMA_MISI = 'Pembeli', kunciAsli = (nama: string) => { const i = TETANGGA_LAMA.findIndex(([, n]) => n === nama); return nama === 'Suroso' ? 'Pak RT' : i >= 0 ? `Warga ${i}` : nama in RUPA_GILIRAN ? nama : null; };
  const datang = () => {
    const i = ke++, q0 = jadwal[i], q = misi ? q0 : sesuaikan(q0, (n) => sisa(n) - tamu.reduce((a, o) => a + (o.tahap === 'datang' || o.tahap === 'tunggu' ? o.q.isi[n] ?? 0 : 0), 0) + (kresek?.isi.filter((o) => o.n === n).length ?? 0) + +(tangan?.n === n)), slot = tamu.some((o) => o.slot === 0 && o.tahap !== 'pergi') ? 1 : 0, dari = DATANG[0];
    const kunci = misi && i === 2 ? NAMA_MISI : `Jaga ${i}`, o = d.tamu(kunci, misi ? ANTRE[i].look : LOOK[q.siapa.nama], dari, W.rot + Math.PI) as Orang & { laju?: number }; Object.assign(o, { patuh: true, dipegang: true, laju: 1.6 });
    const asli = kunciAsli(q.siapa.nama), baru = !misi && !kenal(s, q.siapa.nama); if (!misi) kenalan(s, q.siapa.nama);
    const n: Tamu = { q, o, rute: [...DATANG.slice(1), SLOT[slot]], m: new Pemeran(kunci, o.c, o), kunci, nama: misi ? NAMA_MISI : sebutan(s, q.siapa.nama), slot, tahap: 'datang', ditanya: false, bersih: true, sabar: 1, bawa: null, uang: null, asli: !misi && asli ? d.orang(asli) : undefined, i }; n.m.mood = 'senang'; tamu.push(n);
    if (baru) kata('Mbah', `Itu ${n.nama}, Le. Layani yang ramah, ya.`, mMbah);
  };
  const minta = (o: Tamu, lagi = false) => {
    if (misi) return bilang(o, ANTRE[o.i].minta, lagi); const j = o.q.siapa.jenis, u = ucapan(o.q.isi), kopi = o.q.siapa.nama === 'Suroso' && !!o.q.isi.kopi;
    bilang(o, lagi ? `${u[0].toUpperCase()}${u.slice(1)}. ${j === 'anak' ? 'Gitu, Bang.' : `Sudah, itu saja, ${sapaan(o)}.`}` : j === 'anak' ? `Bang, beli ${u}!` : kopi ? `Biasa, Le, ${u}. Buat di pos.` : j === 'ibu' ? `Beli ${u}, ya, Nak.` : `Le, ${u}.`, lagi);
  };
  const kesal = (o: Tamu, n = 0.2) => { o.sabar -= misi ? 0 : n; o.bersih = false; o.m.mood = o.sabar < 0.45 ? 'kesal' : 'biasa'; };
  const pulang = (o: Tamu) => { o.tahap = 'pergi'; o.m.lihat = null; o.m.klip = null; o.rute = [...PULANG]; Object.assign(o.o, { ke: undefined, laju: 1.7 }); jeda = Math.max(jeda, 1.4); };
  /** Barangnya sudah jadi milik pembeli. */
  const lunas = (o: Tamu) => { for (const [n, b] of daftar(o.q.isi)) { terjual(s, n, b); penuh[n] -= b; isi.diambil[n] = Math.max(0, (isi.diambil[n] ?? 0) - b); } catat.dilayani++; if (o.bersih) catat.benar++; pulang(o); };
  const serahkan = (o: Tamu) => {
    const k = kresek!, c = periksaKresek(o.q.isi, k.isi), kurang = daftar(c.kurang)[0], lebih = daftar(c.lebih)[0], nama = (n: NamaBarang) => (BARANG[n].sebut ?? BARANG[n].nama).toLowerCase();
    if (!c.pas) {
      o.m.main('geleng'); sfx.fail(); kesal(o); if (misi) return bilang(o, lebih && !(lebih[0] in o.q.isi) ? ANTRE[o.i].salah : kurang ? `${nama(kurang[0])[0].toUpperCase()}${nama(kurang[0]).slice(1)}nya kurang, ${o.i ? 'Dek' : 'Bang'}.` : `Kebanyakan ${nama(lebih[0])}nya.`);
      return bilang(o, c.rusak.length ? `Lho, ${nama(c.rusak[0])}nya rusak ini, ${sapaan(o)}. Tolong ganti, ya.` : lebih && !(lebih[0] in o.q.isi) ? `Saya nggak pesan ${nama(lebih[0])}, ${sapaan(o)}.`.replace('Saya', o.q.siapa.jenis === 'anak' ? 'Aku' : 'Saya') : kurang ? `${nama(kurang[0])[0].toUpperCase()}${nama(kurang[0]).slice(1)}nya kurang, ${sapaan(o)}.` : `${nama(lebih[0])[0].toUpperCase()}${nama(lebih[0]).slice(1)}nya kebanyakan, ${sapaan(o)}.`);
    }
    kresek = null; kirim = k.m; o.bawa = k.m; o.tahap = 'uang'; o.m.main('terima'); lempar(k.m, titik(KRESEK, A).clone(), (v) => o.o.c.telapakTangan('L', v).setY(v.y - leher(k.m)), () => { kirim = null; }, true); sfx.kertas();
    if (o.q.kejadian === 'utang') return utang(o); if (o.q.kejadian === 'kurang') return kurangUang(o); tawarkan(o); if (misi) aku(ANTRE[o.i].hitung); else bilang(o, o.q.uang === o.q.harga ? `Pas, ya, ${sapaan(o)}. ${rupiah(o.q.harga)}.` : `Ini uangnya, ${rupiah(o.q.kejadian === 'lebih' ? o.q.harga : o.q.uang)}.`);
  };
  const tawarkan = (o: Tamu) => { o.uang = lembaran(o.q.uang); scene.add(o.uang); o.m.main('beri'); };
  const batalBeli = (o: Tamu) => { for (const [n, b] of daftar(o.q.isi)) isi.diambil[n] = Math.max(0, (isi.diambil[n] ?? 0) - b); o.bawa?.removeFromParent(); o.bawa = null; terbang = terbang.filter((q) => q.m !== kirim); kirim = null; catat.dilayani++; if (o.bersih) catat.benar++; pulang(o); };
  const utang = (o: Tamu) => hud.ask(o.nama, `Uangnya ketinggalan, ${sapaan(o)}. Utang dulu ${rupiah(o.q.harga)}, ya? Besok dibayar.`, [
    { text: 'Boleh, tapi kucatat di buku Mbah', run: () => { geser(s, 1); lunas(o); bilang(o, 'Iya, catat saja. Makasih, ya.'); } },
    { text: 'Bawa saja, nggak usah bilang Mbah', run: () => { geser(s, -1); catat.rugi += o.q.harga; lunas(o); bilang(o, 'Wah, enak ini. Makasih, ya.'); } },
    { text: 'Maaf, nggak bisa', run: () => { batalBeli(o); bilang(o, 'Ya sudah. Nanti balik lagi.'); } }]);
  const kurangUang = (o: Tamu) => { const k = o.q.harga - o.q.uang; hud.ask(o.nama, `Uangku cuma ${rupiah(o.q.uang)}, Bang. Kurang ${rupiah(k)}...`, [
    ...(s.money >= k ? [{ text: `Kutambahi dari uangku (${rupiah(k)})`, run: () => { geser(s, 1); s.money -= k; o.q = { ...o.q, uang: o.q.harga }; tawarkan(o); bilang(o, 'Makasih, Bang! Abang baik banget.'); } }] : []),
    { text: 'Nggak apa-apa, segitu saja', run: () => { catat.rugi += k; o.q = { ...o.q, harga: o.q.uang }; tawarkan(o); bilang(o, 'Beneran? Makasih, Bang!'); } },
    { text: 'Nggak bisa, harus pas', run: () => { batalBeli(o); o.m.mood = 'sedih'; bilang(o, 'Yah... ya sudah, Bang.'); } }]); };
  const terima = (o: Tamu) => { if (misi && o.i === 2) { buangUang(o.uang); o.uang = null; return kelebihanMisi(); } const m = o.uang!; o.uang = null; uang = { t: o, m }; o.m.main(null); lempar(m, m.position, diTangan, () => { if (uang?.m === m) { genggam.add(m); m.position.set(-0.004, -0.004, 0); m.rotation.set(-0.12, 0, 0); } }); sfx.kertas(); };
  const keKaleng = () => {
    const { t: o, m } = uang!; uang = null; m.getWorldPosition(A); terbang = terbang.filter((q) => q.m !== m); lempar(m, A.clone(), (v) => titik([KALENG[0], KALENG[1] + 0.12, KALENG[2]], v), () => buangUang(m)); sfx.coin(); const q = o.q;
    if (q.kejadian === 'lebih') { return hud.ask('', `Lho, uangnya kelebihan ${rupiah(q.uang - q.harga)}. ${o.nama} sudah mau pulang.`, [
      { text: 'Panggil dan kembalikan', run: () => { tindakan(s, 'kembalikanUang'); lunas(o); sfx.coin(); bilang(o, `Eh, iya. Makasih, ya, ${sapaan(o)}. Jujur kamu.`); } },
      { text: 'Diam saja, masukkan ke saku', run: () => { tindakan(s, 'simpanUang'); s.money += q.uang - q.harga; lunas(o); hud.toast('Kamu masukkan ke saku. Mbah tidak melihat.', 3); } }]); }
    if (q.uang === q.harga) { bilang(o, o.q.siapa.jenis === 'anak' ? 'Makasih, Bang!' : `Makasih, ya, ${sapaan(o)}.`); return lunas(o); }
    o.tahap = 'kembali'; kembali = []; o.m.main('terima');
  };
  const kasih = (o: Tamu) => {
    const jumlah = kembali.reduce((a, b) => a + b, 0), b = selisih(o.q.uang, o.q.harga, jumlah), q = misi ? ANTRE[o.i] : null;
    if (b < 0 || (q && b > 0)) { kembali = []; o.m.main('geleng'); sfx.fail(); kesal(o); return bilang(o, q ? (b > 0 ? q.banyak! : q.kurang!) : o.q.siapa.jenis === 'anak' ? 'Kurang, Bang. Hitung lagi, deh.' : `Kok kurang kembaliannya, ${sapaan(o)}? Coba hitung lagi.`); }
    if (b > 0) { catat.rugi += b; o.bersih = false; } const m = lembaran(jumlah); lempar(m, diTangan(A).clone(), (v) => o.o.c.telapakTangan('R', v), () => buangUang(m)); sfx.coin(); kembali = []; bilang(o, q ? q.pas! : o.q.siapa.jenis === 'anak' ? 'Makasih, Bang!' : `Makasih, ya, ${sapaan(o)}.`); lunas(o);
  };
  const lagiUang = () => tamu.find((o) => o.tahap === 'uang' || o.tahap === 'kembali');

  // ---------- akhir ----------
  const tampak = (v: boolean) => { main = v; lengan.visible = kaleng.visible = v; if (!v) kiri.visible = false; for (const m of pecahan) m.visible = false; layarnya.hidden = !v; p.char.root.visible = !v; hud.prompt(null); isi.angkat(null); };
  /** Pembeli terakhir di misi: ceritanya diteruskan cutscene yang sama seperti dulu. */
  let lapor = false, belanjaan: THREE.Object3D | null = null; // selama cutscene kreseknya dipegang adegannya, sesudah itu dibawa pulang lagi
  const kelebihanMisi = () => {
    const o = tamu.at(-1)!; hud.gumam(null); antrean.length = 0; bicara = null; tampak(false); belanjaan = o.bawa; belanjaan?.removeFromParent(); terbang.length = 0; Object.assign(o.o, { patuh: false, dipegang: false, ke: undefined, laju: undefined }); o.o.c.usaiEkspresi(); lunas(o); o.o.ke = undefined; tamu.length = 0; p.kendali = null;
    d.lakon(kelebihan(ANTRE[2]), (j) => {
      if (j === 'simpan') { tindakan(s, 'simpanUang'); geser(s, -2); s.money += 500; } else { tindakan(s, 'kembalikanUang'); geser(s, 2); }
      lapor = true; usai(j === 'simpan' ? 'simpan' : 'kembalikan');
    }, [['kembalikan', 'Panggil dan kembalikan'], ['simpan', 'Diam saja, masukkan ke saku']]);
  };
  /** Pembeli yang masih ada saat Farel selesai: berjalan pulang menyusuri jalan, dan baru dihapus sesudah tidak terlihat. */
  const antar = (o: Orang & { laju?: number }, kunci: string, rute: P2[], bawa: THREE.Object3D | null, asli?: Orang) => {
    const sisaRute = [...rute, LUAR], usaiJalan = () => { bawa?.removeFromParent(); if (d.orang(kunci) === o) d.pamitkan(kunci); if (asli) asli.c.root.visible = true; }; o.c.usaiEkspresi(); Object.assign(o, { patuh: true, dipegang: true, laju: 1.7, ke: undefined });
    d.titip({ update: (dt: number) => { if (d.orang(kunci) !== o || (!d.terlihat(o) && !(asli && d.terlihat(asli)))) return false; if (asli) asli.c.root.visible = false; susuri(o, sisaRute); if (bawa) pegangBenda(bawa, o.c, 'L', jinjingan(bawa), t, dt); return true; }, buang: usaiJalan });
  };
  let berhenti = false; // Farel sendiri yang minta sudah
  const sudahan = () => { for (const o of tamu) if (o.tahap !== 'pergi') { bilang(o, 'Ya sudah, besok saja.', false); pulang(o); } berhenti = true; ke = jadwal.length; };
  const selesai = () => {
    tamat = 0.01; hud.prompt(null); if (tangan) kembalikan();
    const h = selesaiJaga(s, catat), cepat = catat.dilayani < catat.dijadwalkan; kata('Mbah', !catat.dilayani ? 'Ya sudah, main sana. Besok lagi, ya.' : h.bonus ? 'Wah, beres semua! Ini upahmu, sama permen buat di jalan.' : cepat && h.upah ? `${berhenti ? 'Sudah capek?' : 'Ada yang nggak sabar, ya?'} Ini, upah buat yang tadi.` : catat.rugi ? `Uangnya selisih ${rupiah(catat.rugi)}, Le. Lain kali dihitung pelan-pelan.` : 'Makasih, ya, Le. Ini upahmu.', mMbah, true);
    if (h.upah) { sfx.win(); hud.toast(`Upah jaga ${rupiah(h.upah)}${h.bonus ? ' dan 3 permen' : ''}`, 4.5); }
  };

  // ---------- bidikan ----------
  const semua: Sasaran[] = [], BARANGNYA = DILAYANI.map((n) => ({ n, di: new THREE.Vector3() })), tujuan = (di: THREE.Vector3, r: number, label: string | null, aksi?: () => void, lain: Partial<Sasaran> = {}) => semua.push({ di, r, label, aksi: label ? aksi : undefined, ...lain });
  const V = { kresek: titik([KRESEK[0], KRESEK[1] + 0.13, KRESEK[2]], new THREE.Vector3()), gantung: titik([GANTUNGAN[0], GANTUNGAN[1], GANTUNGAN[2]], new THREE.Vector3()), kaleng: titik([KALENG[0], KALENG[1] + 0.08, KALENG[2]], new THREE.Vector3()) };
  const taruhUang = () => { kembali.pop(); mainkan('klik', { vol: 0.4, laju: 0.9 }); };
  const cari = () => {
    semua.length = 0; const bayarnya = lagiUang(), hitung = bayarnya?.tahap === 'kembali' ? bayarnya : null, kecil = (n: NamaBarang) => BARANG[n].nama.toLowerCase();
    if (hitung) { pecahan.forEach((m, i) => tujuan(m.position, 0.075, `Ambil ${rupiah(PECAHAN[i])}`, () => { if (kembali.length < 14) kembali.push(PECAHAN[i]); mainkan('klik', { vol: 0.4, laju: 1.5 }); })); if (kembali.length) tujuan(V.kaleng, 0.13, `Taruh balik ${rupiah(kembali.at(-1)!)}`, taruhUang); }
    if (uang) tujuan(V.kaleng, 0.16, 'Masukkan ke kaleng', keKaleng);
    for (const o of tamu) {
      if (o.tahap === 'pergi' || o.tahap === 'datang') continue; const di = o.o.c.kepala(new THREE.Vector3()); di.y -= 0.22;
      if (o === hitung) tujuan(di, 0.42, kembali.length ? `Kasih ${rupiah(kembali.reduce((a, b) => a + b, 0))}` : null, () => kasih(o), { catatan: kembali.length ? '' : 'Ambil uangnya dari kaleng dulu' });
      else if (o.uang) tujuan(di, 0.42, 'Terima uangnya', () => terima(o));
      else if (o.tahap === 'tunggu') { const siap = !!kresek?.isi.length && !tangan && !bayarnya; tujuan(di, 0.42, siap ? `Serahkan ke ${o.nama === NAMA_MISI ? 'pembeli' : o.nama}` : tangan ? null : o.ditanya && !misi ? null : 'Tanya lagi', siap ? () => serahkan(o) : () => { o.ditanya = true; kesalTanya(o); minta(o, true); }, { catatan: tangan ? 'Masukkan ke kresek dulu' : '' }); }
    }
    if (!uang && !hitung) {
      if (kresek) { const akhir = kresek.isi.at(-1); tujuan(V.kresek, 0.17, tangan ? `Masukkan ${kecil(tangan.n)}` : akhir ? `Keluarkan ${kecil(akhir.n)}` : null, tangan ? keKresek : dariKresek, { catatan: tangan || akhir ? '' : 'Ambil barangnya dulu' }); } else tujuan(V.gantung, 0.2, bayarnya ? null : 'Ambil kresek', bukaKresek);
      for (const q of BARANGNYA) { isi.titik(q.n, q.di); const ini = tangan?.n === q.n, rp = `${rupiah(BARANG[q.n].harga)}`; if (tangan && !ini) continue; const ada = sisa(q.n) > 0; tujuan(q.di, q.n === 'jagung' || q.n === 'telur' ? 0.17 : 0.14, ini ? (tangan!.rusak ? `Buang ${kecil(q.n)}` : `Taruh balik ${kecil(q.n)}`) : ada ? `Ambil ${kecil(q.n)}` : null, ini ? kembalikan : () => ambil(q.n), { catatan: ada || ini ? rp : 'Habis', barang: ini ? undefined : q.n }); }
      if (mbah && !kresek && !tangan && !bayarnya) { const di = mbah.c.kepala(new THREE.Vector3()); di.y -= 0.12; tujuan(di, 0.26, 'Sudah dulu, Mbah', sudahan); }
    }
    let best = 1, dekat = 9, hasil: Sasaran | null = null; for (const q of semua) { B.copy(q.di).sub(mata); const l = B.length(), a = B.divideScalar(l).angleTo(arah) / Math.max(0.075, q.r / l); dekat = Math.min(dekat, a); if (a < best) { best = a; hasil = q; } }
    // melihat ke tempat kosong sambil memegang sesuatu: yang salah ambil ditaruh balik
    if (!hasil && dekat > 1.7) { if (tangan) hasil = { di: V.gantung, r: 0, label: `${tangan.rusak ? 'Buang' : 'Taruh balik'} ${kecil(tangan.n)}`, aksi: kembalikan }; else if (hitung && kembali.length) hasil = { di: V.gantung, r: 0, label: `Taruh balik ${rupiah(kembali.at(-1)!)}`, aksi: taruhUang }; }
    return hasil;
  };
  const kesalTanya = (o: Tamu) => { if (!misi) { o.sabar -= 0.15; if (o.sabar < 0.45) o.m.mood = 'kesal'; } };
  /** Yang perlu dilakukan sekarang. Pesanannya sendiri tidak pernah ditulis. */
  const tuntun = () => {
    const o = lagiUang(), n = kembali.reduce((a, b) => a + b, 0); if (o?.tahap === 'kembali') return `Harganya ${rupiah(o.q.harga)}, uangnya ${rupiah(o.q.uang)}. Di tanganmu ${rupiah(n)}.${n && s.jaga < 3 ? ' Salah ambil? Lihat ke kaleng merah, lalu taruh balik.' : ''}`; if (!misi && s.jaga > 2) return '';
    if (uang) return 'Masukkan uangnya ke kaleng merah.'; if (o?.uang) return 'Terima uangnya.'; if (!tamu.some((q) => q.tahap === 'tunggu')) return ''; if (!kresek) return tangan ? 'Buka kresek yang digantung di kiri.' : 'Ambil kresek di kiri, lalu cari pesanannya.'; if (tangan) return 'Masukkan ke kresek. Salah ambil? Lihat ke tempat kosong, lalu taruh balik.'; return kresek.isi.length ? 'Kalau sudah lengkap, serahkan ke pembelinya.' : 'Cari pesanannya di rak dan di meja.';
  };
  hud.toast(layar.sentuh ? 'Geser layar untuk melihat ke rak di belakangmu' : `Lihat sekeliling dengan mouse. ${tulisanTombol('interaksi')} atau klik untuk mengambil`, 6);

  return {
    bebas: false, terus: true, get berhenti() { return misi ? undefined : tamat || berhenti || lagiUang() ? null : sudahan; }, get fov() { return main ? 58 : undefined; },
    update(dt: number) {
      if (!main) return; t += dt; ucapkan(dt); if (!misi) s.hour = Math.min(17.4, s.hour + (dt * MENIT_PER_DETIK) / 60);
      for (const o of tamu) susuri(o.o, o.rute); if (tamat) { tamat += dt; if (tamat > 1 && !antrean.length && (!bicara || bicara.t < 0.4)) { tamat = -1e9; usai(); } return; }
      for (const o of [...tamu]) {
        if (o.tahap === 'datang' && !o.o.ke) { o.tahap = 'tunggu'; o.o.yaw = W.rot + Math.PI; minta(o); }
        if (o.tahap === 'tunggu' && !misi && !hud.blocking) { o.sabar -= dt / SABAR; if (o.sabar < 0.45 && o.m.mood !== 'kesal') o.m.mood = 'kesal'; if (o.sabar <= 0) { bilang(o, o.q.siapa.jenis === 'anak' ? 'Lama banget, Bang. Nggak jadi, deh.' : `Kelamaan, ${sapaan(o)}. Besok saja, ya.`); pulang(o); } }
        if (o.tahap === 'pergi' && !o.o.ke) { o.bawa?.removeFromParent(); o.o.c.usaiEkspresi(); d.pamitkan(o.kunci); tamu.splice(tamu.indexOf(o), 1); if (o.asli) o.asli.c.root.visible = true; }
      }
      const aktif = tamu.filter((o) => o.tahap !== 'pergi'), berikut = jadwal[ke];
      if ((jeda -= dt) <= 0 && berikut && !(misi && aktif.length) && (!aktif.length || (berikut.bareng && aktif.length === 1 && aktif[0].tahap !== 'datang'))) { if (s.hour < 17 || misi) datang(); else ke = jadwal.length; }
      if (!berikut && !aktif.length && !uang && !bicara && !antrean.length && !misi) return selesai();
      const baru = tadiTanya; tadiTanya = hud.blocking; // tombol yang menjawab pertanyaan tidak boleh sekaligus mengambil barang
      if (hud.blocking) { bidik.className = ''; catatan.textContent = ''; return isi.angkat(null); }
      const { x, y } = input.axis(); if (x || y) input.putar(x * dt * 620, -y * dt * 420); // jempol kiri atau tombol jalan ikut mengarahkan pandangan
      sasaran = cari(); bidik.className = sasaran?.label ? 'kena' : ''; catatan.textContent = sasaran?.catatan ?? ''; langkah.textContent = tuntun(); hud.prompt(sasaran?.label ?? null); isi.angkat(sasaran?.barang && !tangan && sisa(sasaran.barang) > 0 ? sasaran.barang : null);
      if (!baru && sasaran?.aksi && (input.hit('interaksi') || input.klik.baru)) { sasaran.aksi(); isi.angkat(null); }
    },
    akhir(dt: number) {
      if (!main) return; const c = d.camera.position, jumlah = bicara?.t ?? 0;
      for (const o of tamu) {
        if (o.asli) o.asli.c.root.visible = false; o.m.lihat = o.tahap === 'pergi' ? null : 'Farel'; const keras = bicara?.m === o.m && jumlah > 0.4 ? (suaraDialog.sisa() === null ? 0.45 + 0.4 * Math.sin(t * 17) : suaraDialog.keras()) : -1;
        if (o.tahap === 'kembali' && !o.m.klip) o.m.main('terima'); if (o.uang && !o.m.klip) o.m.main('beri');
        o.m.update(dt, keras, (_, v) => v.copy(c), true, c, !!o.o.ke); if (o.uang) { pegangBenda(o.uang, o.o.c, 'R', o.uang.userData.kertas ? 'uang' : SODOR, t, dt); }
        if (o.bawa && o.bawa !== kirim) pegangBenda(o.bawa, o.o.c, 'L', jinjingan(o.bawa), t, dt);
      }
      if (mbah && mMbah) { if (!tamat) { mMbah.raihKe = 1; mMbah.tuju = (v) => { const k = t * 0.9; return titik([DUDUK_MBAH.u + 0.1 + Math.sin(k) * 0.14, 0.62 + Math.max(0, Math.sin(k * 2)) * 0.1, DUDUK_MBAH.v + 0.42], v); }; } else mMbah.raihKe = 0; mMbah.lihat = bicara?.m === mMbah ? 'Farel' : null; mMbah.mood = 'senang'; mMbah.update(dt, bicara?.m === mMbah ? 0.45 + 0.4 * Math.sin(t * 17) : -1, (_, v) => v.copy(c), true, c, true); }
    },
    kamera(c: THREE.PerspectiveCamera, lihat: THREE.Vector3, dt: number) {
      if (!main) return false; const h = input.yaw + Math.PI, r = wrap(h - W.rot), q = halus((1 - Math.cos(r)) / 2), naikTurun = batas(-(input.pitch - 0.2) * 1.5, -1.15, 0.6);
      // badannya ikut bergeser: ke arah rak saat berbalik, dan ke samping saat menoleh
      titik([batas(0.32 + Math.sin(r) * 1.05, -0.8, 1.05), 1.56, 0.3 - 0.95 * q], A); if (mata.lengthSq()) mata.lerp(A, Math.min(1, dt * 7)); else mata.copy(A);
      arah.set(Math.sin(h) * Math.cos(naikTurun), Math.sin(naikTurun), Math.cos(h) * Math.cos(naikTurun)); c.position.copy(mata); lihat.copy(mata).add(arah); c.lookAt(lihat); c.updateMatrixWorld();
      naik += ((tangan || uang || kembali.length ? 1 : 0) - naik) * Math.min(1, dt * 9); const goyang = Math.sin(t * 1.6) * 0.004; lengan.position.set(0.2, -0.36 + naik * 0.17 + goyang, -0.48).applyQuaternion(c.quaternion).add(mata); lengan.quaternion.copy(c.quaternion); lengan.visible = naik > 0.03; cekal.visible = !!tangan; jepit.visible = !tangan; lengan.updateMatrixWorld(true);
      // tangan kiri menjemput kresek dari gantungannya, dan menyodorkannya sampai diambil pembeli
      const jinjing = terbang.find((o) => o.tangan && o.t < 0.5); A.set(-0.55, -0.34, 0.05).applyQuaternion(c.quaternion).add(mata); if (!kiri.visible) kiri.position.copy(A); if (jinjing) { A.copy(jinjing.m.position); A.y += leher(jinjing.m); } if (jinjing && jinjing.t > 0) kiri.position.copy(A); else kiri.position.lerp(A, 1 - Math.exp(-dt * 13)); kiri.quaternion.setFromUnitVectors(LENGAN_KIRI, B.set(-0.34, -0.42, 0.1).applyQuaternion(c.quaternion).add(mata).sub(kiri.position).applyQuaternion(balik.copy(c.quaternion).invert()).normalize()).premultiply(c.quaternion); /* lengannya selalu mengarah ke bahu */ kiri.visible = !!jinjing || kiri.position.distanceTo(A) > 0.05;
      for (const o of [...terbang]) { o.t = Math.min(1, o.t + dt / o.lama); const k = halus(o.t); o.m.position.lerpVectors(o.dari, o.ke(A), k); o.m.position.y += Math.sin(k * Math.PI) * 0.08; if (o.t >= 1) { terbang = terbang.filter((q) => q !== o); o.usai?.(); } }
      const hitung = tamu.some((o) => o.tahap === 'kembali'); pecahan.forEach((m, i) => { m.visible = hitung; m.position.y = JAJAR(i)[1] + 0.03 + (sasaran?.di === m.position ? 0.03 : 0); }); uangHitung();
      return true;
    },
    tutup() {
      tampak(false); layarnya.remove(); hud.gumam(null); suaraDialog.henti(); hud.prompt(null); buangUang(lengan); buangUang(kiri); bersihkan(kaleng, ...pecahan); for (const o of terbang) o.m.removeFromParent(); if (kresek) kresek.m.removeFromParent(); if (uang) buangUang(uang.m);
      for (const n of NAMA_BARANG) isi.diambil[n] = 0; for (const o of tamu) { buangUang(o.uang); antar(o.o, o.kunci, o.tahap === 'pergi' ? o.rute.slice(0, -1) : PULANG.slice(0, 2), o.bawa, o.asli); } const ibu = misi && !tamu.length ? d.orang(NAMA_MISI) : undefined; if (ibu && belanjaan) scene.add(belanjaan); if (ibu) antar(ibu, NAMA_MISI, PULANG.slice(Math.hypot(ibu.x - SLOT[0].x, ibu.z - SLOT[0].z) < 1.5 ? 0 : 1, 2), belanjaan);
      if (duduk) { const { x, z, yaw } = LETAK.warung; Object.assign(duduk, { duduk: undefined, ke: undefined, dipegang: false, patuh: false, x, z, yaw }); duduk.c.usaiEkspresi(); }
      p.kendali = null; const q = lapor ? dw(0.86, 0.44) : DEPAN; p.teleport(q.x, q.z); p.yaw = lapor ? W.rot : W.rot + Math.PI; /* di misi langsung disambung adegan lapor di balik meja */ input.yaw = W.rot + 0.35; input.pitch = 0.3; p.char.root.visible = true; if (!misi) d.luncur();
    },
  };
  /** Uang kembalian yang sudah diambil, dikipaskan di tangan. */
  function uangHitung() { const jumlah = kembali.length, lama = genggam.userData.uang as THREE.Object3D | undefined; if ((genggam.userData.n ?? 0) === jumlah) return; genggam.userData.n = jumlah; buangUang(lama ?? null); genggam.userData.uang = undefined; if (!jumlah) return; const g = new THREE.Group(); kembali.slice(-7).forEach((n, i, a) => { const m = bentukUang(n); m.position.set((i - a.length / 2) * 0.022, 0.012, i * 0.004); m.rotation.set(n <= 500 ? 1.2 : -0.3, 0, (a.length / 2 - i) * 0.18); g.add(m); }); genggam.userData.uang = g; genggam.add(g); }
}
/** Misi hari 2: tiga pembeli yang sama seperti ceritanya, lebih mudah, dan tidak ada yang kehabisan sabar. */
export const jaga: Buat = (d, usai) => buat(d, true, usai);
/** Pekerjaan sehari-hari sesudahnya, sekali sehari. */
export const jagaRutin: Buat = (d, usai) => buat(d, false, usai);
