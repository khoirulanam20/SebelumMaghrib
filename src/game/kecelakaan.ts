import * as THREE from 'three';
import type { Look } from '../actors/character';
import type { Jenis } from '../actors/bentukKendaraan';
import type { Player } from '../actors/player';
import { WARGA } from '../actors/warga';
import { pointBlocked } from '../world/collision';
import { PUSAT, walkHeight, type P2 } from '../world/layout';
import { RANJANG } from '../world/puskesmas';
import { titikRuang } from '../world/ruang';
import { duduk } from './mainan';
import type { Babak, Kamera, Lakon, P3 } from './sutradara';

// Farel di jalan raya: yang dikatakan sopir, adegan sesudah tertabrak, dan puskesmas.
export type Ucapan = 'omel1' | 'omel2' | 'omel3' | 'makasih' | 'nyaris' | 'celaka';
/** Kalimat tiap sopir. Teksnya kunci rekaman, jadi tidak boleh ada yang sama. */
const MOBIL: [string, Record<Ucapan, string>] = ['Sopir mobil', { omel1: 'Dek, minggir dulu, ya. Bahaya di situ.', omel2: 'Rumahmu di mana? Nanti saya bilangin Mbahmu, lho.', omel3: 'Ya sudah, saya lewat sebelah aja.', makasih: 'Terima kasih, ya, Dek. Hati-hati.', nyaris: 'Aduh, Dek! Tadi hampir saja. Lihat jalan dulu, ya.', celaka: 'Aduh, Dek! Kamu nggak apa-apa? Bisa berdiri?' }];
export const KATA_SOPIR: Record<Jenis, [nama: string, kata: Record<Ucapan, string>]> = {
  angkot: ['Sopir angkot', { omel1: 'Minggir, Dek! Penumpang saya telat ini!', omel2: 'Mau ikut naik apa mau jadi polisi tidur?', omel3: 'Ya udah, saya yang ngalah, deh!', makasih: 'Nah, gitu. Makasih, Dek.', nyaris: 'Astaga! Kalau nyebrang lihat kanan kiri, Dek!', celaka: 'Ya ampun, Dek! Bisa berdiri nggak?' }],
  motor: ['Pengendara motor', { omel1: 'Awas, Dek! Minggir!', omel2: 'Ini jalan, bukan lapangan bola!', omel3: 'Hadeh. Saya lewat pinggir aja, deh.', makasih: 'Nah, makasih, Dek!', nyaris: 'Woi, hampir aja! Lihat-lihat kalau nyebrang!', celaka: 'Astaga, Dek! Maaf, saya kaget! Sakit nggak?' }],
  keluarga: MOBIL, sedan: MOBIL,
};
export const BIDAN: Look = { ...WARGA.ibu, shirt: 0xf7f8f4, pants: 0xf0f2ee, veil: 0xf7f8f4, skirtColor: 0xf0f2ee, skirtPrint: undefined, feet: 0x3a3a44 };
const TAMU = 'Ibu warga';

interface Mobil extends P2 { yaw: number; P: number; L: number }
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), maju = (a: P2, sudut: number, r: number): P2 => ({ x: a.x + Math.sin(sudut) * r, z: a.z + Math.cos(sudut) * r });
/** Di pinggir jalan: sopirnya turun, seorang warga datang, lalu berangkat ke puskesmas. */
export function adeganJalan(jenis: Jenis, look: Look, m: Mobil, farel: P2): Lakon {
  const [nama, kata] = KATA_SOPIR[jenis], s = Math.sin(m.yaw), c = Math.cos(m.yaw), sisi = Math.sign((farel.x - m.x) * c - (farel.z - m.z) * s) || 1, samping = sisi * (m.L + 0.45);
  const di = { x: m.x + c * samping + s * 0.6, z: m.z - s * samping + c * 0.6 }, ke = Math.atan2(di.x - farel.x, di.z - farel.z), dekat = jarak(di, farel) > 1.1 ? maju(farel, ke, 1.05) : di;
  // tidak di dalam kendaraan, tembok, atau pohon, dan orangnya terlihat dari sana
  const luar = (q: P2, sela: number) => { const x = q.x - m.x, z = q.z - m.z; return Math.abs(x * s + z * c) > m.P + sela || Math.abs(x * c - z * s) > m.L + sela; };
  const lapang = (q: P2, y: number, sela = 0.35) => luar(q, sela) && [0.25, 0.5, 0.75].every((t) => luar({ x: dekat.x + (q.x - dekat.x) * t, z: dekat.z + (q.z - dekat.z) * t }, 0)) && [0.3, 0.55, 0.8, 1].every((t) => { const x = farel.x + (q.x - farel.x) * t, z = farel.z + (q.z - farel.z) * t; return luar({ x, z }, 0) && !pointBlocked(x, walkHeight(farel.x, farel.z) + 0.6 + (y - 0.6) * t, z); });
  const sudut = (r: number, y: number, calon: number[]) => ke + (calon.find((a) => lapang(maju(farel, ke + a, r), y)) ?? calon[0]);
  const kam = (r: number, y: number, calon: number[], o: Omit<Kamera, 'dari' | 'ke' | 'lama'> & { lama?: number }): Kamera => { const a = sudut(r, y, calon), t = (q: P2, h: number): P3 => [q.x, walkHeight(q.x, q.z) + h, q.z]; return { lama: 4, ...o, dari: t(maju(farel, a, r), y), ke: t(maju(farel, a + 0.12, r * 0.88), y * 0.96) }; };
  const datang = sudut(7, 1, [Math.PI, 2.6, -2.6, 2, -2, 1.4, -1.4]), warga = maju(farel, datang, 7), temani = maju(farel, datang, 1.15);
  return {
    farel: { hadap: dekat, diam: true }, pemeran: {}, langsung: true, potong: true, tamu: { [nama]: { look, di, yaw: ke + Math.PI }, [TAMU]: { look: WARGA.ibuPasar, di: warga, yaw: datang + Math.PI } },
    awal: [{ siapa: 'Farel', mood: 'sedih', lihat: nama }, { siapa: nama, mood: 'kaget', lihat: 'Farel' }, { siapa: TAMU, mood: 'kaget', lihat: 'Farel' }],
    babak: [
      { lama: 1.7, kamera: kam(2.9, 0.75, [1.5, -1.5, 1.1, -1.1, 1.9, -1.9, 2.4, -2.4], { lihat: 'Farel', naik: 0.1, fov: 48 }), isyarat: [{ siapa: nama, ke: dekat, laju: 2.3 }] },
      { siapa: nama, teks: kata.celaka, jeda: 0.2, kamera: kam(2.5, 1.0, [2.5, -2.5, 2, -2, 1.5, -1.5], { lihat: nama, naik: -0.12, fov: 44 }), isyarat: [{ siapa: nama, klip: 'merendah', hadap: farel }] },
      { siapa: 'Farel', teks: 'Aduh... lututku perih.', jeda: 0.3, kamera: kam(1.7, 0.85, [0.7, -0.7, 1.1, -1.1, 0.4, -0.4, 1.6, -1.6], { lihat: 'Farel', naik: -0.12, fov: 38 }), isyarat: [{ siapa: TAMU, ke: temani, laju: 2.8 }] },
      { siapa: TAMU, teks: 'Bawa ke Puskesmas aja, deket kok. Ayo, saya temani.', jeda: 0.1, kamera: kam(3, 1.35, [1.4, -1.4, 1, -1, 1.9, -1.9, 0.6, -0.6], { lihat: 'Farel', naik: 0.45, fov: 48 }), isyarat: [{ siapa: TAMU, hadap: farel, klip: 'tunjuk' }, { t: 1.6, siapa: nama, klip: 'angguk' }] },
      { lama: 6, acara: [[0, 'kePuskesmas']] },
    ],
  };
}

const TP = PUSAT.puskesmas, q = (u: number, v: number) => titikRuang('puskesmas', [u, v]), q3 = (u: number, y: number, v: number): P3 => { const p = q(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TEPI = { u: RANJANG.u + 0.25, v: RANJANG.v + RANJANG.d / 2 + 0.02 }, BU = { u: TEPI.u + 0.1, v: TEPI.v + 0.62 };
/** Farel duduk di tepi ranjang periksa. */
export function diRanjang(p: Player) {
  const o = q(TEPI.u, TEPI.v), y = walkHeight(o.x, o.z); let t = 0; p.bangun(true); p.teleport(o.x, o.z);
  p.kendali = (dt) => { t += dt; const c = p.char, d = duduk(RANJANG.atas, -0.12, t); c.dudukan = d; c.root.position.set(o.x, y, o.z); c.root.rotation.set(0, TP.rot, 0); p.pose = 'duduk'; p.speed = 0; p.yaw = TP.rot; p.pos.set(o.x, y + d.pinggul.y - 0.43, o.z); c.update(dt, 'duduk', 0); };
}
/** `ke` = kecelakaan yang keberapa sejak awal cerita; `lagi` = hari ini sudah pernah, jadi versi pendek. */
export function adeganPuskesmas(ke: number, lagi: boolean): Lakon {
  const B = 'Bu Bidan', hadapan = q(TEPI.u, TEPI.v), pulang: Babak = { lama: 0.7, acara: [[0, 'dariPuskesmas']] };
  const luas: Kamera = { dari: q3(1.3, 1.55, -0.35), ke: q3(0.75, 1.4, -0.6), lihat: q3(TEPI.u + 0.1, 0.75, TEPI.v), fov: 50, lama: 4.5 }, rapat: Kamera = { dari: q3(0.45, 0.95, -1.5), ke: q3(0.32, 0.92, -1.52), lihat: q3(TEPI.u + 0.05, 0.75, TEPI.v + 0.25), fov: 42, lama: 5 };
  const dasar = { farel: { hadap: hadapan, diam: true }, langsung: true, potong: true, tamu: { [B]: { look: BIDAN, di: q(BU.u, BU.v), yaw: TP.rot + Math.PI } }, awal: [{ siapa: 'Farel', mood: 'sedih', lihat: q3(TEPI.u, 0.5, TEPI.v + 0.3) }, { siapa: B, klip: 'pungut', lihat: q3(TEPI.u + 0.08, 0.45, TEPI.v + 0.2) }] } satisfies Omit<Lakon, 'babak' | 'pemeran'>;
  if (lagi) return { ...dasar, pemeran: {}, babak: [{ lama: 1.9, kamera: luas }, { siapa: B, teks: 'Kamu lagi, kamu lagi. Sini, plesternya Ibu ganti.', jeda: 0.6, kamera: rapat, isyarat: [{ siapa: B, lihat: 'Farel' }, { t: 0.6, siapa: 'Farel', mood: 'malu' }], acara: [[0.4, 'plester']] }, pulang] };
  const datang = ['Kata Bu RT kamu ketabrak! Mbah langsung lari ke sini.', 'Lagi, Le? Jantung Mbah ini sudah tua, lho.'][ke - 1] ?? 'Mbah sampai hafal jalan ke sini, saking seringnya.', mbah = q(-0.98, -1.48), geser = q(-1.95, -1.2);
  return {
    ...dasar, pemeran: { Mbah: { ...q(0.35, 0.7), yaw: TP.rot + Math.PI } },
    babak: [
      { lama: 2.2, kamera: luas },
      { siapa: B, teks: 'Tahan sebentar, ya. Ini agak perih.', jeda: 0.1, kamera: rapat },
      { siapa: 'Farel', teks: 'Aduh, aduh... pelan-pelan, Bu.', jeda: 0.3, kamera: { dari: q3(0.2, 1.15, -1.55), ke: q3(0.1, 1.13, -1.57), lihat: 'Farel', naik: -0.04, fov: 32, lama: 3 }, isyarat: [{ siapa: 'Farel', lihat: q3(TEPI.u + 0.9, 0.75, TEPI.v + 0.7) }], acara: [[0.2, 'plester']] },
      { siapa: B, teks: 'Nah, sudah. Lecet aja. Tapi nyebrangnya lihat kanan kiri, ya.', jeda: 0.1, kamera: { dari: q3(0, 1.3, -2.15), ke: q3(-0.08, 1.28, -2.1), lihat: B, naik: -0.12, fov: 44, lama: 5 }, isyarat: [{ siapa: B, klip: 'telunjuk', mood: 'senang', lihat: 'Farel' }, { siapa: 'Farel', klip: null, lihat: B, mood: 'malu' }] },
      { siapa: 'Mbah', teks: datang, jeda: 0.2, kamera: { dari: q3(0.1, 1.25, -2.15), ke: q3(0, 1.25, -2.1), lihat: 'Mbah', naik: -0.08, fov: 46, lama: 5 }, isyarat: [{ siapa: 'Mbah', mood: 'kaget', lihat: 'Farel', ke: mbah, laju: 2.2 }, { siapa: B, klip: null, ke: geser, laju: 1.3 }, { siapa: ['Farel', B], lihat: 'Mbah' }, { t: 1.4, siapa: 'Mbah', klip: 'bicaraA', hadap: hadapan }, { t: 1.4, siapa: B, hadap: hadapan }] },
      { siapa: 'Farel', teks: 'Maaf, Mbah. Nanti aku lihat kanan kiri dulu.', jeda: 0.2, kamera: { dari: q3(0.15, 1.1, -1.75), ke: q3(0.05, 1.08, -1.77), lihat: 'Farel', naik: -0.04, fov: 34, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'tunduk' }] },
      { siapa: 'Mbah', teks: 'Yang penting kamu nggak apa-apa, Le.', jeda: 0.7, kamera: { dari: q3(0.5, 1.3, -1.95), ke: q3(0.38, 1.27, -1.93), lihat: q3(-1.05, 0.9, -1.65), fov: 42, lama: 4 }, isyarat: [{ siapa: 'Mbah', sentuh: { siapa: 'Farel', di: 'kepala' }, klip: 'merendah', mood: 'senang' }, { siapa: 'Farel', klip: null, t: 0.5, mood: 'senang' }] },
      pulang,
    ],
  };
}
/** Orang di dalam ruangan ikut digambar di sana, termasuk bayangannya. */
export const diDalam = (o: THREE.Object3D, ya: boolean) => o.traverse((m) => { for (const l of [2, 3]) ya ? m.layers.enable(l) : m.layers.disable(l); });
