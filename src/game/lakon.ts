import { SAMPINGAN_LAKON } from './lakonSampingan';
import { WARGA } from '../actors/warga';
import { PLACES, PUSAT, TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import { MENGAJAR } from './lakonMengajar';
import { HARI2 } from './lakonHari2';
import { JALUR_LAKON } from './lakonJalur';
import { KEPING_LAKON } from './lakonKeping';
import { HARI3 } from './lakonHari3';
import { HARI4 } from './lakonHari4';
import { HARI5_SEPEDA } from './lakonHari5Sepeda';
import { HARI5_YANTO } from './lakonHari5Yanto';
import { HARI6 } from './lakonHari6';
import { AGEN_WARUNG } from './lakonAgen';
import { HARI7 } from './lakonHari7';
import type { Babak, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Cutscene yang mengalir sendiri. Diputar oleh Sutradara.
const L = PLACES.lapangan, di = (dx: number, dz: number): P2 => ({ x: L.x + dx, z: L.z + dz }), t3 = (dx: number, y: number, dz: number): P3 => [L.x + dx, walkHeight(L.x + dx, L.z + dz) + y, L.z + dz];
const bola = LETAK.mainBola, F = di(0, 0.5);
const JATUH = di(0.95, -1.35), AMBIL = di(0.78, -1.64), KAKI = di(-0.12, 0.16), MAJU = di(0.42, -1.5);
const ANAK = ['Dafa', 'Anak bola', 'Anak kecil'], SEMUA = [...ANAK, 'Rizky', 'Nabila'];

// markas: u ke kanan, v ke depan, dihitung dari tengah gubuknya
const M = TEMPAT.markas, dm = (u: number, v: number) => diTapak(M, u, v), m3 = (u: number, y: number, v: number): P3 => { const p = dm(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TAMU = dm(-0.05, 4.05), RADIO = m3(-1.05, 0.78, 0.45);
// depan rumah: a ke arah rumah, b ke samping kanannya Rangga
const P = PLACES.panggil, arah = Math.atan2(PLACES.rumah.x - P.x, PLACES.rumah.z - P.z), dp = (a: number, b: number): P2 => ({ x: P.x + Math.sin(arah) * a - Math.cos(arah) * b, z: P.z + Math.cos(arah) * a + Math.sin(arah) * b }), p3 = (a: number, y: number, b: number): P3 => { const p = dp(a, b); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TIMUR = { x: P.x + 9, z: P.z - 0.1 };

// halte pasar: s sepanjang jalan (positif = arah datangnya angkot), v ke samping dari tepi jalan (positif = sisi halte)
const dj = (s: number, v: number): P2 => ({ x: PLACES.halteKota.x - s, z: -1.55 - v }), naik3 = (p: P2, y: number): P3 => [p.x, walkHeight(p.x, p.z) + y, p.z], j3 = (s: number, y: number, v: number) => naik3(dj(s, v), y);
/** Kerangka seseorang: `a` ke depannya, `b` ke kirinya. */
const kerangka = (o: P2, yaw: number) => { const d = (a: number, b: number): P2 => ({ x: o.x + Math.sin(yaw) * a + Math.cos(yaw) * b, z: o.z + Math.cos(yaw) * a - Math.sin(yaw) * b }); return [d, (a: number, y: number, b: number) => naik3(d(a, b), y)] as const; };
const TURUN = dj(0.3, 2.75), H = PLACES.halteKota, MAINAN = ((o: P2, k: P2): P3 => { const l = Math.hypot(k.x - o.x, k.z - o.z); return naik3({ x: o.x + ((k.x - o.x) / l) * 0.5, z: o.z + ((k.z - o.z) / l) * 0.6 }, 0.55); })(H, dj(0.5, 0));
const Y = LETAK.ojekPasar, [dy, y3] = kerangka(Y, Y.yaw);
/** Memutari motornya kalau Farel datang dari sisi lain: lewat depan, atau lewat belakang kalau ia memang dari belakang. */
const putariMotor = (p: P2): P2[] => { const s = Math.sin(Y.yaw), c = Math.cos(Y.yaw), a = (p.x - Y.x) * s + (p.z - Y.z) * c, b = (p.x - Y.x) * c - (p.z - Y.z) * s; return b > 0.6 ? [] : a + ((1.9 - a) * (-0.5 - b)) / (0.35 - b) > 1 || a > 1 ? [dy(1.9, 0.35)] : [dy(-1.5, 0.9)]; };
// Mbah menunggu di ujung jembatan kecil di depan rumah
const MB = { x: PLACES.rumah.x - 0.45, z: LETAK.halaman.z - 0.2, yaw: 0 }, [db, b3] = kerangka(MB, MB.yaw), SAMPAI = db(0.56, 0.02);
const RT = PLACES.balai, RTY = PUSAT.balai.rot, [dr, r3] = kerangka(RT, RTY), ANTAR = dr(0.86, 0), LARI_DAFA = dr(2.6, -7);
const MAIN = di(0, 4.6);
/** Letak bola di adegan garam dan di kaki Rangga. */
export const TITIK_BOLA = { balaiDari: dr(1.5, -5), balaiKe: dr(1.05, -0.62), rangga: di(0.2, -2.15) };

export const LAKON: Record<string, Lakon> = {
  ...HARI2, ...KEPING_LAKON, ...MENGAJAR, ...HARI3, ...HARI4, ...HARI5_SEPEDA, ...HARI5_YANTO, ...HARI6, ...AGEN_WARUNG, ...SAMPINGAN_LAKON, ...JALUR_LAKON, ...HARI7,
  pembuka: {
    farel: { di: TURUN, hadap: H }, langsung: true, sepi: true, pemeran: {}, tamu: { Kernet: { look: WARGA.kernet, di: dj(21, 2.7), yaw: 0 } },
    awal: [{ siapa: 'Farel', tampak: false, klip: 'mainGimbot', bawa: 'gimbot' }, { siapa: 'Kernet', klip: 'kernet', mood: 'senang' }],
    babak: [
      { lama: 4.6, kamera: { dari: [304, 30, 50], ke: [280, 16, 32], lihat: [250, 2, -12], fov: 46, lama: 4.8 } },
      { siapa: 'Kernet', teks: 'Sukamaju! Sukamaju! Yang turun, yang turun!', lama: 4.4, jeda: 0.2, acara: [[0, 'angkotDatang']], kamera: { dari: j3(-5.6, 1.0, 3.3), ke: j3(-4.4, 1.1, 3.15), lihat: 'Kernet', naik: -0.16, fov: 42, fovKe: 40, lama: 4.6 } },
      // turun, dan angkotnya pergi
      { lama: 2.6, acara: [[1.6, 'angkotPergi']], kamera: { dari: j3(-3.4, 1.0, 3.0), ke: j3(-3.1, 1.0, 3.2), lihat: 'Farel', naik: 0.06, fov: 47, lama: 2.8 },
        isyarat: [{ siapa: 'Farel', tampak: true, ke: H, laju: 1.1 }, { t: 1.2, siapa: 'Kernet', lihat: 'Farel' }] },
      { siapa: 'Farel', teks: 'Akhirnya sampai juga. Yah... baterainya habis.', lama: 5, jeda: 0.7, kamera: { dari: j3(1.0, 1.02, 2.7), ke: j3(0.75, 0.98, 2.95), lihat: 'Farel', naik: -0.2, fov: 36, fovKe: 33, lama: 5 },
        isyarat: [{ siapa: 'Farel', hadap: dj(0.5, 0), mood: 'senang', lihat: j3(-6, 1.8, -5) }, { t: 0.9, siapa: 'Farel', lihat: j3(9, 1.8, -5) }, { t: 1.7, siapa: 'Farel', lihat: MAINAN, klip: 'ketukGimbot', mood: 'kaget' }, { t: 3.2, siapa: 'Farel', klip: 'ketukGimbot', mood: 'kesal' }, { t: 4.5, siapa: 'Farel', bawa: null, klip: 'lesu', lihat: null, mood: 'sedih' }] },
      // tinggal sendirian di tepi jalan
      { lama: 3, kamera: { dari: j3(-4.4, 1.9, -2.6), ke: j3(-5.2, 2.2, -3.2), lihat: j3(1.6, 0.9, 4.2), fov: 44, lama: 3.2 }, isyarat: [{ t: 1.5, siapa: 'Farel', klip: null, mood: 'biasa', hadap: Y, lihat: null }] },
    ],
  },
  mangkal: {
    farel: { di: dy(0.75, 1.35), hadap: Y, lewat: putariMotor }, pemeran: { 'Mas Yanto': Y }, potong: true, sepi: true, awal: [{ siapa: 'Mas Yanto', mood: 'biasa', lihat: null }, { siapa: 'Farel', lihat: 'Mas Yanto' }],
    babak: [
      // dari belakang Farel, kameranya bergeser ke depan motor selagi ia berjalan mendekat
      { lama: 3.3, kamera: { dari: y3(4.3, 1.5, -1.5), ke: y3(3.9, 1.45, -1.4), lihat: y3(0.1, 0.95, 0.55), fov: 42, lama: 3.4, geser: 1.3 }, isyarat: [{ t: 0.5, siapa: 'Mas Yanto', klip: 'menguap' }, { t: 2.45, siapa: 'Mas Yanto', lihat: 'Farel', mood: 'kaget' }] },
      { siapa: 'Mas Yanto', teks: 'Cucunya Mbah, ya? Ayo naik! Buat kamu, gratis.', jeda: 0.2, kamera: { dari: y3(2.25, 1.35, 1.35), ke: y3(2.0, 1.35, 1.3), lihat: y3(-0.1, 1.05, 0.1), fov: 40, fovKe: 37, lama: 4.4 },
        isyarat: [{ siapa: 'Mas Yanto', klip: 'lambai', mood: 'senang' }, { t: 1.7, siapa: 'Mas Yanto', klip: 'tepukJok' }] },
      { lama: 1.5, kamera: { dari: y3(1.65, 1.15, 0.25), ke: y3(1.6, 1.12, 0.35), lihat: 'Farel', naik: -0.14, fov: 38, lama: 1.6 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'senang' }, { t: 0.85, siapa: 'Farel', ke: dy(0, 0.75), laju: 1.3, lihat: null }] },
    ],
  },
  bertemuMbah: {
    farel: { di: db(3.7, 0.2), hadap: MB }, langsung: true, pemeran: { Mbah: MB }, awal: [{ siapa: 'Mbah', lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Mbah', mood: 'senang' }],
    babak: [
      { siapa: 'Farel', teks: 'Mbah! Farel datang!', lama: 2.3, jeda: 0, kamera: { dari: b3(-0.85, 1.5, 0.75), ke: b3(-0.6, 1.45, 0.75), lihat: 'Farel', naik: -0.1, fov: 42, lama: 2.5 },
        isyarat: [{ siapa: 'Farel', ke: SAMPAI, laju: 3.1 }, { t: 0.4, siapa: 'Mbah', klip: 'rentang', mood: 'senang' }] },
      { siapa: 'Mbah', teks: 'Walah, Le... udah gede sekarang. Sini, Mbah lihat dulu.', jeda: 0.3, kamera: { dari: b3(0.45, 1.2, -1.95), ke: b3(0.42, 1.18, -1.65), lihat: b3(0.26, 1.06, 0), fov: 42, fovKe: 38, lama: 5.4 },
        isyarat: [{ siapa: 'Mbah', klip: 'rentang' }, { t: 1.6, siapa: 'Mbah', klip: 'merendah', sentuh: { siapa: 'Farel', di: 'pipi' } }, { t: 1.8, siapa: 'Farel', mood: 'malu' }, { t: 4.6, siapa: 'Mbah', sentuh: null, klip: null }] },
      { siapa: 'Mbah', teks: 'Mainannya mati? Ya syukur. Berarti kamu bisa lihat jalan.', kamera: { dari: b3(1.05, 1.2, 1.55), ke: b3(0.95, 1.2, 1.4), lihat: b3(0.16, 1.1, 0), fov: 38, lama: 4.6 },
        isyarat: [{ siapa: 'Farel', bawa: 'gimbot', klip: 'mainGimbot', mood: 'sedih' }, { siapa: 'Mbah', klip: 'tunjuk' }, { t: 1.9, siapa: 'Mbah', klip: 'bicaraC', mood: 'senang' }, { t: 3.4, siapa: 'Farel', bawa: null, klip: null, lihat: 'Mbah', mood: 'biasa' }] },
      { siapa: 'Mbah', teks: 'Tolong antar garam ini ke Pak RT, ya. Orangnya lagi di balai desa.', kamera: { dari: b3(0.35, 1.05, 1.75), ke: b3(0.38, 1.05, 1.6), lihat: b3(0.3, 0.92, 0), fov: 42, lama: 4.6 },
        isyarat: [{ siapa: 'Mbah', bawa: 'garam', klip: 'beri' }, { t: 0.5, siapa: 'Farel', klip: 'terima', sambut: { dari: 'Mbah', sisi: 'R' } }, { t: 1.35, siapa: 'Farel', bawa: 'garam' }, { t: 1.35, siapa: 'Mbah', bawa: null }, { t: 1.7, siapa: 'Mbah', klip: null }, { t: 2.3, siapa: 'Mbah', klip: 'tunjuk' }, { t: 2.6, siapa: 'Farel', lihat: naik3(RT, 1.2) }] },
      // Farel langsung mau lari, jadi Mbah menyuruhnya pelan-pelan
      { siapa: 'Mbah', teks: 'Jangan kelamaan, ya. Bu RT sudah nunggu, mau masak.', jeda: 0.35, kamera: { dari: b3(1.05, 1.2, 1.55), ke: b3(0.95, 1.2, 1.42), lihat: b3(0.16, 1.05, 0), fov: 39, lama: 4.8 },
        isyarat: [{ siapa: 'Farel', lihat: 'Mbah', klip: null }, { t: 0.2, siapa: 'Mbah', klip: 'bicaraC', lihat: 'Farel' }, { t: 3.6, siapa: 'Farel', mood: 'kaget', hadap: db(4, 0.2), lihat: naik3(RT, 1.2) }] },
      { siapa: 'Mbah', teks: 'Pelan-pelan aja, Le. Di sini nggak ada yang ngejar. Kecuali ayam.', jeda: 0.5, kamera: { dari: b3(-0.05, 1.3, 1.45), ke: b3(0, 1.28, 1.3), lihat: 'Farel', naik: -0.08, fov: 38, fovKe: 35, lama: 5 },
        isyarat: [{ siapa: 'Farel', lihat: 'Mbah', hadap: MB, mood: 'biasa' }, { t: 0.3, siapa: 'Mbah', klip: 'merendah', sentuh: { siapa: 'Farel', di: 'kepala' } }, { t: 1, siapa: 'Farel', klip: 'angguk', mood: 'senang' }, { t: 2.9, siapa: 'Mbah', sentuh: null, klip: null }, { t: 3.9, siapa: 'Farel', mood: 'kaget' }] },
      { lama: 0.9, kamera: { dari: b3(0, 1.28, 1.3), ke: b3(-0.5, 1.45, 1.5), lihat: 'Farel', naik: -0.1, fov: 40, lama: 1.2, geser: 0.4 }, isyarat: [{ siapa: 'Farel', bawa: null, klip: null, lihat: null, mood: 'biasa', hadap: db(4, 0.2) }, { siapa: 'Mbah', klip: 'lambai' }] },
    ],
  },
  garam: {
    farel: { di: ANTAR, hadap: RT }, pemeran: { 'Pak RT': { ...RT, yaw: RTY }, Dafa: { ...dr(1.7, -10), yaw: 0 } }, langsung: true, sambil: true, sepi: true, tinggal: ['Dafa'], awal: [{ siapa: 'Farel', klip: 'terengah', mood: 'kaget' }, { siapa: 'Pak RT', lihat: 'Farel', mood: 'biasa' }],
    babak: [
      { lama: 1.7, kamera: { dari: r3(0.55, 1.15, 2.5), ke: r3(0.55, 1.1, 2.25), lihat: r3(0.42, 0.92, 0), fov: 40, lama: 2 } },
      { siapa: 'Farel', teks: 'Permisi, Pak. Ini... garam dari Mbah.', lama: 3.2, jeda: 0.2, kamera: { dari: r3(0.12, 1.3, -1.95), ke: r3(0.15, 1.27, -1.8), lihat: r3(0.5, 1.12, 0), fov: 44, fovKe: 42, lama: 3.6 },
        isyarat: [{ siapa: 'Farel', lihat: 'Pak RT' }, { t: 1.2, siapa: 'Farel', klip: 'beri', bawa: 'garam', mood: 'senang' }, { t: 1.9, siapa: 'Pak RT', klip: 'terimaRendah', sambut: { dari: 'Farel', sisi: 'L' } }, { t: 2.7, siapa: 'Pak RT', bawaKiri: 'garam' }, { t: 2.7, siapa: 'Farel', bawa: null }, { t: 3, siapa: 'Farel', klip: null }] },
      { siapa: 'Pak RT', teks: 'Lho, garamnya diantar cucunya Mbah? Kok penuh bulu ayam begitu?', lama: 5.4, jeda: 0.5, kamera: { dari: r3(1.5, 1.3, 1.6), ke: r3(1.4, 1.3, 1.48), lihat: r3(0.34, 1.18, 0), fov: 44, fovKe: 42, lama: 5.4 },
        isyarat: [{ siapa: 'Pak RT', klip: 'bicaraA', mood: 'kaget' }, { siapa: 'Farel', klip: 'garuk', mood: 'malu' }, { t: 1.8, siapa: 'Pak RT', sentuh: { siapa: 'Farel', di: 'kepala' }, klip: 'merendah' }, { t: 2.7, siapa: 'Pak RT', sentuh: null, bawa: 'bulu', klip: 'amati' }], acara: [[2.7, 'cabutBulu']] },
      // bola menggelinding ke kakinya, dan Dafa datang mengejar
      { lama: 2.3, acara: [[0, 'bolaKeFarel']], kamera: { dari: r3(2.7, 0.5, -0.9), ke: r3(2.6, 0.6, -0.95), lihat: r3(0.8, 0.62, -0.5), fov: 48, lama: 2.4 }, isyarat: [{ siapa: 'Pak RT', klip: null }, { t: 1, siapa: 'Farel', hadap: dr(1.1, -2), lihat: r3(1.05, 0.17, -0.62), mood: 'kaget' }, { siapa: 'Dafa', ke: dr(1.15, -1.25), laju: 4 }] },
      { siapa: 'Dafa', teks: 'Bolaku! Makasih, ya!', lama: 2, jeda: 0.3, kamera: { dari: r3(-0.75, 1.1, -0.8), ke: r3(-0.6, 1.08, -0.75), lihat: r3(1.0, 0.8, -0.68), fov: 43, fovKe: 40, lama: 2.4 }, isyarat: [{ siapa: 'Dafa', lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', lihat: 'Dafa', mood: 'biasa' }, { t: 1.2, siapa: 'Farel', mood: 'senang' }] },
      // Dafa lari lagi, dan Farel memandangi dari jauh
      { lama: 2.6, acara: [[0.2, 'bolaDigiring']], kamera: { dari: r3(0.75, 0.95, -4.0), ke: r3(0.65, 1.0, -4.4), lihat: r3(0.95, 0.8, -0.6), fov: 42, lama: 2.8 }, isyarat: [{ t: 0.2, siapa: 'Dafa', ke: LARI_DAFA, laju: 3.2, lihat: null }, { t: 0.7, siapa: 'Farel', hadap: LARI_DAFA }, { t: 1.4, siapa: 'Pak RT', bawa: null, lihat: 'Farel', mood: 'senang' }] },
      { siapa: 'Pak RT', teks: 'Itu Dafa. Anak-anak lagi main bola di lapangan.', jeda: 0.2, kamera: { dari: r3(1.5, 1.2, -2.0), ke: r3(1.4, 1.2, -1.75), lihat: r3(0.36, 1.1, 0), fov: 42, fovKe: 39, lama: 4 },
        isyarat: [{ siapa: 'Pak RT', lihat: 'Farel' }, { siapa: 'Pak RT', klip: 'bicaraA' }, { t: 0.4, siapa: 'Farel', lihat: 'Pak RT' }, { t: 1.7, siapa: 'Farel', lihat: naik3(LARI_DAFA, 0.9) }] },
      { siapa: 'Pak RT', teks: 'Sana, ikut. Garamnya aman sama Bapak.', jeda: 0.2, kamera: { dari: r3(1.3, 1.25, -0.85), ke: r3(1.2, 1.25, -0.8), lihat: 'Pak RT', naik: -0.16, fov: 40, lama: 3.6 }, isyarat: [{ siapa: 'Farel', lihat: 'Pak RT' }, { siapa: 'Pak RT', klip: 'angguk', mood: 'senang' }, { t: 1.6, siapa: 'Pak RT', klip: 'bicaraC' }] },
      { siapa: 'Farel', teks: 'Iya, Pak. Makasih, Pak!', jeda: 0.3, kamera: { dari: r3(0.75, 1.15, -1.6), ke: r3(0.75, 1.12, -1.45), lihat: 'Farel', naik: -0.14, fov: 38, lama: 2.6 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'senang' }, { siapa: 'Pak RT', klip: null }] },
      // Dafa sudah menunggu di depan; kamera lalu turun ke belakang Farel
      { lama: 1.5, kamera: { dari: r3(0.6, 1.5, 1.7), ke: r3(0.65, 1.55, 2.0), lihat: r3(1.5, 0.8, -4), fov: 46, lama: 1.6 }, isyarat: [{ siapa: 'Farel', hadap: LARI_DAFA, lihat: null, klip: null }, { siapa: 'Dafa', lihat: 'Farel' }, { t: 0.2, siapa: 'Dafa', klip: 'lambai' }, { siapa: 'Pak RT', klip: 'lambai' }] },
    ],
  },
  bolehIkut: {
    farel: { di: MAIN, hadap: L }, pemeran: bola, awal: [{ siapa: 'Farel', klip: 'taliTas', lihat: 'Rangga', mood: 'malu' }, { siapa: ['Rangga', 'Rizky', 'Nabila', 'Dafa'], lihat: 'Farel' }],
    babak: [
      { lama: 2.2, acara: [[0, 'bolaDiRangga']], kamera: { dari: t3(-1.3, 1.5, -4.6), ke: t3(-0.95, 1.4, -4.2), lihat: t3(0.1, 0.8, 2.5), fov: 44, lama: 2.4 } },
      { siapa: 'Farel', teks: 'Boleh ikut main, nggak?', jeda: 0.3, kamera: { dari: t3(0.75, 1.02, 2.75), ke: t3(0.62, 1.0, 3.0), lihat: 'Farel', naik: -0.16, fov: 35, lama: 2.6 }, isyarat: [{ siapa: 'Farel', klip: 'taliTas', lihat: 'Rangga' }] },
      { lama: 2.4, kamera: { dari: t3(0.5, 1.12, 0.35), ke: t3(0.3, 1.1, 0.1), lihat: t3(0.25, 0.82, -2.3), fov: 48, lama: 2.6 },
        isyarat: [{ siapa: 'Rizky', lihat: 'Nabila' }, { siapa: 'Nabila', lihat: 'Rizky' }, { siapa: 'Rangga', lihat: 'Dafa' }, { t: 0.5, siapa: 'Dafa', lihat: 'Rangga', klip: 'angkatBahu' }, { t: 1.7, siapa: 'Rangga', lihat: 'Farel', mood: 'senang' }] },
      { lama: 2.3, acara: [[0.35, 'bolaDigulirkan']], kamera: { dari: t3(1.3, 0.45, 4.3), ke: t3(1.05, 0.55, 4.7), lihat: t3(0.1, 0.45, 0.6), lihatKe: t3(0, 0.55, 3.2), fov: 44, lama: 2.3 }, isyarat: [{ siapa: 'Rangga', klip: 'tiruTendang' }, { t: 1, siapa: 'Farel', klip: null, lihat: naik3(PLACES.bola, 0.17), mood: 'senang' }] },
    ],
  },
  sandalTerbang: {
    farel: { di: F, hadap: bola.Rangga }, sandal: true, pemeran: bola, tinggal: ['Rangga'],
    tamu: { 'Anak bola': { look: WARGA.anakBola, di: di(2.95, -1.7), yaw: -1.2 }, 'Anak kecil': { look: WARGA.anakKecil, di: di(1.15, -3.1), yaw: -0.35 } },
    awal: [
      { siapa: [...SEMUA, 'Rangga'], lihat: 'sandal', mood: 'kaget' }, { siapa: 'Rangga', klip: 'lipatTangan', mood: 'biasa' }, { siapa: 'Farel', lihat: 'sandal', mood: 'kaget', klip: 'engklek' },
    ],
    babak: [
      // sandalnya turun dari langit, menyambung dari tendangan
      { lama: 1.75, kamera: { dari: t3(1.35, 0.3, 0.35), ke: t3(1.25, 0.24, 0.1), lihat: 'sandal', fov: 46, fovKe: 40, lama: 1.8 }, benda: [[0, (b) => b.lempar(JATUH, 0.95, t3(0.55, 4.1, 0))]],
        isyarat: [{ t: 0.95, siapa: ['Dafa', 'Anak kecil'], klip: 'kaget' }] },
      { siapa: 'Farel', teks: 'Aduh... sandalku!', jeda: 0.1, kamera: { dari: t3(-0.75, 0.6, -1.75), ke: t3(-0.6, 0.72, -1.45), lihat: 'Farel', naik: -0.28, fov: 36, lama: 2.4 },
        isyarat: [{ siapa: 'Farel', mood: 'malu' }, { siapa: SEMUA, lihat: 'Farel' }] },
      { siapa: 'Dafa', teks: 'Sandalnya terbang! Anak kota nendangnya pakai sandal!', jeda: -0.15, kamera: { dari: t3(0.75, 0.75, 0.15), ke: t3(1.0, 0.8, -0.2), lihat: 'Dafa', naik: -0.28, fov: 34, fovKe: 31, lama: 5 },
        isyarat: [{ siapa: 'Dafa', mood: 'senang', klip: 'tunjuk' }, { t: 0.5, siapa: ['Anak bola', 'Anak kecil'], mood: 'senang', klip: 'tertawa' }, { t: 2, siapa: 'Dafa', lihat: 'Anak bola' }, { t: 2.1, siapa: 'Dafa', klip: 'tiruTendang' }, { t: 3.6, siapa: 'Dafa', klip: 'tertawa', lihat: 'Farel' }, { t: 1, siapa: 'Farel', klip: 'tunduk', lihat: null }] },
      { siapa: 'Anak-anak', teks: 'Anak kota! Anak kota!', mulut: ANAK, jeda: -0.2, kamera: { dari: t3(0.85, 1.35, 2.15), ke: t3(0.78, 1.28, 1.8), lihat: t3(0.75, 0.68, -2.2), fov: 42, lama: 3.6 },
        isyarat: [{ siapa: ANAK, klip: 'sorak', lihat: 'Farel' }, { siapa: 'Rangga', lihat: 'Dafa', mood: 'kesal' }, { t: 1.9, siapa: 'Farel', klip: 'garuk' }] },
      { siapa: 'Rizky', teks: 'Kasihan... tapi nanti kita ikut kena.', kamera: { dari: t3(-0.55, 1.0, 0.1), ke: t3(-0.95, 0.95, -0.3), lihat: t3(-2.28, 0.84, -1.62), fov: 33, fovKe: 31, lama: 6.5 },
        isyarat: [{ siapa: 'Rizky', mood: 'sedih', lihat: 'Farel' }, { t: 0.9, siapa: 'Rizky', lihat: 'Nabila', klip: 'bisik' }, { siapa: 'Nabila', mood: 'biasa', klip: 'lipatTangan', lihat: 'Farel' }] },
      { siapa: 'Nabila', teks: 'Udah, diam aja. Nanti kita dibales.', isyarat: [{ siapa: 'Nabila', lihat: 'Rizky', mood: 'kesal', klip: 'geleng' }, { t: 1.2, siapa: 'Rizky', klip: 'tunduk' }, { t: 1.7, siapa: 'Nabila', lihat: 'Dafa' }] },
      // sandal Rangga beda warna: kakinya melangkah maju lebih dulu, baru wajahnya
      { lama: 1.7, kamera: { dari: t3(0.12, 0.18, -0.6), ke: t3(0.22, 0.24, -0.3), lihat: t3(0.3, 0.14, -2.1), lihatKe: t3(0.46, 0.18, -1.55), fov: 30, lama: 1.8 },
        isyarat: [{ siapa: 'Rangga', klip: null, ke: MAJU, laju: 1.05 }, { siapa: [...ANAK, 'Rizky', 'Nabila', 'Farel'], lihat: 'Rangga' }] },
      { siapa: 'Rangga', teks: 'Yang ketawa lagi, lawan aku. Dia bareng aku.', jeda: 0.5, kamera: { dari: t3(1.75, 0.92, -0.3), ke: t3(1.6, 1.0, -0.5), lihat: 'Rangga', naik: -0.13, fov: 34, fovKe: 31, geser: 0.8, lama: 3.6 },
        isyarat: [{ siapa: 'Rangga', hadap: di(1.9, -2), lihat: 'Dafa', klip: 'pinggang' }, { t: 0.5, siapa: ANAK, klip: null }, { t: 1.75, siapa: 'Rangga', klip: 'tunjukBelakang' }, { t: 2.6, siapa: 'Rangga', klip: 'pinggang' }] },
      { lama: 1.35, kamera: { dari: t3(0.95, 1.05, 0.1), ke: t3(1.1, 1.02, -0.05), lihat: t3(2.15, 0.84, -2.2), fov: 38, lama: 1.6 },
        isyarat: [{ siapa: ANAK, mood: 'kaget', klip: 'kecut' }, { t: 0.12, siapa: 'Dafa', ke: di(2.2, -2.55), laju: 0.9, mundur: true }, { t: 0.2, siapa: 'Anak bola', ke: di(3.2, -1.85), laju: 0.8, mundur: true }, { t: 0.85, siapa: ANAK, mood: 'malu', klip: 'tunduk', lihat: null }, { t: 0.2, siapa: 'Rangga', klip: null, ke: AMBIL, laju: 1.2 }] },
      // memungut sandal
      { lama: 1.9, kamera: { dari: t3(-0.95, 0.62, 0.05), ke: t3(-0.75, 0.75, 0), lihat: 'Rangga', naik: -0.26, fov: 38, lama: 2 },
        isyarat: [{ siapa: 'Rangga', hadap: JATUH, lihat: 'sandal', klip: 'pungut', mood: 'biasa' }, { t: 0.25, siapa: 'Rangga', tangan: 'raih' }, { t: 0.85, siapa: 'Rangga', tangan: 'pegang' }, { t: 1.05, siapa: 'Rangga', klip: null, hadap: F }, { t: 1.4, siapa: 'Rangga', lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', klip: null, lihat: 'Rangga', mood: 'biasa' }] },
      { siapa: 'Rangga', teks: 'Tendanganmu jelek. Tapi sandalmu jago terbang.', jeda: 0.1, kamera: { dari: t3(0.72, 1.22, 1.8), ke: t3(0.64, 1.16, 1.5), lihat: 'Rangga', naik: -0.2, fov: 32, fovKe: 30, lama: 4 },
        isyarat: [{ siapa: 'Rangga', lihat: 'Farel' }, { t: 1.5, siapa: 'Rangga', klip: 'lempar' }], benda: [[1.98, (b) => b.lempar(KAKI, 0.55)]] },
      { lama: 1.8, kamera: { dari: t3(-0.95, 0.34, -0.8), ke: t3(-0.85, 0.5, -0.95), lihat: t3(-0.05, 0.12, 0.35), lihatKe: 'Farel', naik: -0.15, fov: 38, lama: 1.5 },
        isyarat: [{ siapa: 'Farel', lihat: 'sandal' }, { t: 0.25, siapa: 'Farel', klip: 'pakaiSandal' }, { t: 1, siapa: 'Farel', lihat: 'Rangga', mood: 'senang' }], benda: [[0.62, (b) => b.pakai()]] },
      { siapa: 'Farel', teks: 'Makasih, ya. Namaku Farel.', jeda: 0.15, kamera: { dari: t3(0.8, 1.05, -1.3), ke: t3(0.66, 1.05, -1.05), lihat: 'Farel', naik: -0.14, fov: 32, fovKe: 30, lama: 3 },
        isyarat: [{ siapa: 'Farel', klip: 'angguk' }, { t: 1, siapa: 'Farel', klip: 'tunjukDada' }] },
      { siapa: 'Rangga', teks: 'Aku Rangga. Kalau ada yang ganggu, bilang aja namaku.', jeda: 0.3, kamera: { dari: t3(0.66, 1.18, 1.6), ke: t3(0.95, 1.35, 2.3), lihat: 'Rangga', naik: -0.2, fov: 31, fovKe: 40, lama: 4.4 },
        isyarat: [{ siapa: 'Rangga', klip: 'tunjukDada', lihat: 'Farel' }, { t: 1.6, siapa: 'Rangga', klip: 'bicaraC' }, { t: 2.3, siapa: 'Farel', klip: 'angguk' }, { t: 0.6, siapa: SEMUA, lihat: 'Rangga' }] },
      // langsung diajak main: bolanya sudah di kaki Rangga, lalu latihannya menyambung
      { siapa: 'Rangga', teks: 'Sekarang main beneran. Kamu satu tim sama aku.', jeda: 0.15, kamera: { dari: t3(-0.75, 1.0, 1.15), ke: t3(-0.6, 1.0, 0.75), lihat: 'Rangga', naik: -0.16, fov: 34, fovKe: 32, lama: 4 }, acara: [[0, 'bolaDiRangga']], // sebelum gambar pertamanya, supaya bolanya tidak tampak pindah
        isyarat: [{ siapa: 'Rangga', klip: 'tunjuk', mood: 'senang' }, { t: 1.9, siapa: 'Rangga', klip: 'tunjukDada' }, { siapa: 'Farel', klip: null, lihat: 'Rangga', mood: 'senang' }] },
      { siapa: 'Farel', teks: 'Tapi tendanganku jelek.', jeda: 0.3, kamera: { dari: t3(1.0, 1.0, -1.15), ke: t3(0.85, 1.0, -0.9), lihat: 'Farel', naik: -0.14, fov: 33, fovKe: 31, lama: 2.6 },
        isyarat: [{ siapa: 'Farel', klip: 'garuk', mood: 'malu' }, { t: 1.7, siapa: 'Farel', mood: 'biasa' }] },
      // dari belakang Farel, supaya kameranya tinggal turun saat latihannya mulai
      { lama: 1.3, kamera: { dari: t3(-0.75, 1.55, 2.5), ke: t3(-0.55, 1.6, 2.8), lihat: t3(0.35, 0.75, -1.4), fov: 46, fovKe: 49, lama: 1.4 }, isyarat: [{ siapa: 'Farel', klip: null }, { siapa: 'Rangga', lihat: 'Farel', klip: 'angguk', mood: 'senang' }] },
    ],
  },

  dipanggil: {
    farel: { hadap: P }, pemeran: { Rangga: LETAK.depanRumah }, tinggal: ['Rangga'], awal: [{ siapa: 'Rangga', klip: 'lipatTangan', lihat: 'Farel' }, { siapa: 'Farel', lihat: 'Rangga' }],
    babak: [
      { siapa: 'Rangga', teks: 'Woi, Rel! Sini!', lama: 2.3, jeda: 0.2, kamera: { dari: p3(2.5, 1.0, 0.95), ke: p3(2.1, 1.02, 0.8), lihat: 'Rangga', naik: -0.16, fov: 36, lama: 2.6 },
        isyarat: [{ t: 0.15, siapa: 'Rangga', klip: 'lambai', mood: 'senang' }] },
      // menunjuk ke timur, ke arah markas, lalu berjalan lebih dulu
      { lama: 2.7, kamera: { dari: [P.x - 1.7, walkHeight(P.x, P.z) + 1.3, P.z - 1.75], ke: [P.x - 1.5, walkHeight(P.x, P.z) + 1.3, P.z - 1.3], lihat: [P.x + 3.2, walkHeight(P.x, P.z) + 0.72, P.z + 0.35], fov: 42, lama: 2.8 },
        isyarat: [{ siapa: 'Rangga', hadap: TIMUR, lihat: null }, { t: 0.2, siapa: 'Rangga', klip: 'tunjuk' }, { t: 1.2, siapa: 'Rangga', lihat: 'Farel' }, { t: 1.75, siapa: 'Rangga', klip: null, lihat: null, ke: { x: P.x + 3, z: P.z - 0.1 }, laju: 1.7 }, { t: 1.6, siapa: 'Farel', hadap: TIMUR, lihat: 'Rangga' }] },
    ],
  },
  tantangan: {
    farel: { di: TAMU, hadap: dm(0.2, 2) }, pemeran: LETAK.markas, radio: true,
    awal: [{ siapa: ['Rangga', 'Dafa'], lihat: 'Farel' }, { siapa: 'Farel', lihat: RADIO }, { siapa: 'Dafa', bawa: 'petasan' }],
    babak: [
      { lama: 2.9, kamera: { dari: m3(4.9, 1.9, 5.3), ke: m3(4.2, 1.7, 5.0), lihat: m3(-0.2, 1.15, 1.7), fov: 47, lama: 3.2 }, isyarat: [{ t: 1.4, siapa: 'Rangga', hadap: TAMU, mood: 'senang' }] },
      { siapa: 'Rangga', teks: 'Selamat datang di markas. Nggak semua orang boleh masuk sini.', kamera: { dari: m3(-1.35, 1.12, 4.75), ke: m3(-1.15, 1.08, 4.35), lihat: 'Rangga', naik: -0.14, fov: 37, fovKe: 34, lama: 4.5 },
        isyarat: [{ siapa: 'Rangga', klip: 'rentang', hadap: TAMU }, { t: 2.5, siapa: 'Rangga', klip: 'lipatTangan' }, { siapa: 'Farel', lihat: 'Rangga' }] },
      { siapa: 'Farel', teks: 'Kalian punya radio juga?', jeda: 0.1, kamera: { dari: m3(-0.75, 1.0, 2.5), ke: m3(-0.72, 1.0, 2.58), lihat: 'Farel', naik: -0.07, fov: 38, lama: 3 },
        isyarat: [{ siapa: 'Farel', lihat: RADIO, mood: 'senang' }, { t: 0.4, siapa: 'Farel', klip: 'tunjuk' }, { siapa: 'Dafa', lihat: 'Farel' }] },
      { lama: 1.3, kamera: { dari: m3(-0.45, 1.12, 1.75), ke: m3(-0.55, 1.08, 1.6), lihat: RADIO, fov: 34, lama: 1.5 }, isyarat: [{ siapa: 'Farel', klip: null }] },
      { siapa: 'Dafa', teks: 'Ini petasan buatanku. Jangan disentuh. Jangan dilihat lama-lama juga.', kamera: { dari: m3(0.75, 1.1, 3.0), ke: m3(0.6, 1.06, 2.98), lihat: m3(-0.95, 0.82, 2.7), fov: 40, lama: 5 },
        isyarat: [{ siapa: 'Dafa', hadap: TAMU, klip: 'pamer', mood: 'senang' }, { siapa: 'Farel', lihat: 'Dafa', hadap: dm(-1.1, 2.3) }, { t: 1.5, siapa: 'Farel', ke: dm(-0.62, 3.4), laju: 0.9 }, { t: 2, siapa: 'Dafa', klip: 'lindungi', mood: 'kesal' }, { t: 3, siapa: 'Farel', ke: TAMU, laju: 0.8 }] },
      // Rangga merendahkan suaranya
      { siapa: 'Rangga', teks: 'Syaratnya gampang. Ambil permen dari warung Mbahmu. Segenggam aja.', jeda: 0.5, kamera: { dari: m3(-0.78, 1.05, 4.0), ke: m3(-0.6, 1.02, 3.72), lihat: 'Rangga', naik: -0.1, fov: 33, fovKe: 30, lama: 5.5 },
        isyarat: [{ siapa: 'Rangga', klip: 'rahasia', mood: 'biasa', lihat: 'Farel' }, { siapa: 'Farel', hadap: dm(0.5, 2.1), lihat: 'Rangga', mood: 'biasa' }, { t: 1.6, siapa: 'Rangga', lihat: 'Dafa' }, { t: 2.3, siapa: 'Rangga', lihat: 'Farel' }, { siapa: 'Dafa', klip: null, lihat: 'Rangga', mood: 'senang' }] },
      { siapa: 'Farel', teks: 'Ambil permen? Dari warung Mbah?', jeda: 0.6, kamera: { dari: m3(0.95, 1.0, 2.6), ke: m3(0.85, 1.0, 2.72), lihat: 'Farel', naik: -0.08, fov: 34, lama: 3 },
        isyarat: [{ siapa: 'Farel', mood: 'kaget' }, { t: 1.8, siapa: 'Farel', mood: 'malu' }, { siapa: 'Rangga', klip: 'lipatTangan' }] },
      { pilih: true, kamera: { dari: m3(-0.3, 1.6, -0.25), ke: m3(-0.27, 1.52, 0.1), lihat: m3(-0.15, 0.85, 3.7), fov: 36, lama: 9 },
        isyarat: [{ siapa: ['Rangga', 'Dafa'], lihat: 'Farel' }, { t: 0.8, siapa: 'Farel', lihat: 'Dafa' }, { t: 2.4, siapa: 'Farel', lihat: null, klip: 'tunduk' }, { t: 4.5, siapa: 'Farel', lihat: 'Rangga', klip: null }], tunggu: [{ siapa: 'Dafa', klip: 'garuk', lihat: 'Rangga' }, { siapa: 'Rangga', klip: 'pinggang' }] },
    ],
    cabang: {
      terima: [
        { lama: 1.5, kamera: { dari: m3(0.95, 1.0, 2.6), ke: m3(0.88, 1.0, 2.7), lihat: 'Farel', naik: -0.08, fov: 34, lama: 2 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'malu', lihat: 'Rangga' }] },
        { lama: 1.6, kamera: { dari: m3(0.25, 1.0, 3.3), ke: m3(0.15, 1.0, 3.22), lihat: 'Dafa', naik: -0.12, fov: 34, lama: 1.8 }, isyarat: [{ siapa: 'Dafa', bawa: null, klip: 'siul', mood: 'senang', lihat: 'Farel' }, { t: 0.35, siapa: 'Dafa', bunyi: 'siul' }] },
        { lama: 3, kamera: { dari: m3(1.75, 1.12, 4.75), ke: m3(1.6, 1.1, 4.65), lihat: m3(0.08, 0.84, 3.8), fov: 34, lama: 3 },
          isyarat: [{ siapa: 'Rangga', klip: null, mood: 'senang', ke: dm(0.22, 3.65), laju: 1.5 }, { t: 1, siapa: 'Rangga', hadap: TAMU, klip: 'tepuk', tepuk: 'Farel' }, { t: 2.4, siapa: 'Rangga', klip: null, tepuk: null }, { t: 1.3, siapa: 'Farel', mood: 'senang' }] },
      ],
      tolak: [
        { siapa: 'Farel', teks: 'Nggak. Itu warung Mbahku.', jeda: 0.35, kamera: { dari: m3(0.95, 1.0, 2.6), ke: m3(0.85, 1.0, 2.72), lihat: 'Farel', naik: -0.04, fov: 34, fovKe: 33, lama: 2.6 }, isyarat: [{ siapa: 'Farel', klip: 'geleng', mood: 'kesal', lihat: 'Rangga' }, { t: 0.5, siapa: 'Rangga', mood: 'kaget', klip: null }] },
        { siapa: 'Dafa', teks: 'Cieee, cucu kesayangan Mbah!', kamera: { dari: m3(0.25, 1.0, 3.3), ke: m3(0.15, 0.98, 3.22), lihat: 'Dafa', naik: -0.14, fov: 34, lama: 2.8 }, isyarat: [{ siapa: 'Dafa', bawa: null, mood: 'senang', klip: 'tunjuk', lihat: 'Farel' }, { t: 1.3, siapa: 'Dafa', klip: 'tertawa' }] },
        // ditatap lama
        { siapa: 'Rangga', teks: 'Hm. Baru kamu yang berani nolak.', jeda: 1.1, kamera: { dari: m3(-0.78, 1.05, 3.9), ke: m3(-0.55, 1.02, 3.6), lihat: 'Rangga', naik: -0.08, fov: 32, fovKe: 30, lama: 5 }, isyarat: [{ siapa: 'Rangga', mood: 'kaget', lihat: 'Farel' }, { t: 1.2, siapa: 'Dafa', klip: null, mood: 'biasa', lihat: 'Rangga' }, { t: 2, siapa: 'Rangga', mood: 'biasa' }] },
        { siapa: 'Rangga', teks: 'Ya udah, kamu tamu. Tapi tamu nggak boleh megang radio.', jeda: 0.6, kamera: { dari: m3(1.9, 1.25, 4.7), ke: m3(2.7, 1.5, 5.2), lihat: m3(-0.15, 0.85, 2.9), fov: 40, lama: 4.6 }, isyarat: [{ siapa: 'Rangga', klip: 'angkatBahu' }, { t: 1.8, siapa: 'Rangga', klip: 'tunjukBelakang' }, { siapa: 'Farel', mood: 'biasa' }, { t: 2.2, siapa: 'Farel', lihat: RADIO }] },
      ],
    },
  },
};
/** Garamnya terlambat: Pak RT menegur sesudah mencabut bulu ayamnya, selebihnya sama. */
LAKON.garamTelat = { ...LAKON.garam, babak: LAKON.garam.babak.flatMap((b) => b.siapa !== 'Pak RT' || !b.teks?.startsWith('Lho') ? [b] : [b,
  { siapa: 'Pak RT', teks: 'Lama sekali, Dek. Ibu sudah nunggu garamnya dari tadi.', jeda: 0.4, kamera: { dari: r3(0.1, 1.35, -1.95), ke: r3(0.13, 1.33, -1.8), lihat: r3(0.4, 1.14, 0), fov: 44, fovKe: 42, lama: 4.8 },
    isyarat: [{ siapa: 'Pak RT', bawa: null, klip: 'bicaraC', lihat: 'Farel', mood: 'kesal' }, { siapa: 'Farel', lihat: 'Pak RT', klip: null, mood: 'malu' }, { t: 2, siapa: 'Farel', klip: 'garuk' }, { t: 4, siapa: 'Pak RT', mood: 'biasa', klip: null }] } as Babak]) };
