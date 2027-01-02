import { terik } from '../core/bunyiAturan';
import type { Permukaan } from '../world/layout';

// Aturan hal-hal kecil yang membuat kampungnya terasa hidup (docs/PLAN-IMERSI.md butir 5, 6, 16 sampai 20, 26 sampai 29).
// Tanpa Three.js dan tanpa keadaan sendiri, supaya bisa diuji di tools/cek-misi.mjs. Tidak ada satu pun yang mengubah laju Farel atau sepedanya.
const jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = (t: number) => { const k = jepit(t); return k * k * (3 - 2 * k); };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- butir 5 dan 29: kaki kotor dan baju basah ----------
/** Semua 0..1. `kotor` = lumpur di kaki dan sandal, `bawah` = celana basah, `atas` = kaus dan rambut basah. */
export interface Noda { kotor: number; bawah: number; atas: number }
export interface Pijak { di: Permukaan; /** Laju Farel (m/detik). */ laju: number; /** Dalamnya air di kakinya (m); 0 = kering. */ dalam: number; /** Derasnya hujan di tempatnya, 0..1. */ hujan: number; /** Di bawah atap. */ teduh: boolean; /** 0..1: tengah hari yang panas. */ terik: number; /** 0..1: tanah masih basah sesudah hujan. */ lembap: number }
/** Lama (detik): lumpur menempel penuh, luntur di air, dan baju mengering di udara biasa. Satu jam game = 120 detik. */
export const NODA = { menempel: 2.5, luntur: 1.6, kering: 110, /** Air setinggi ini (m) membasahi celana, dan setinggi ini membasahi kaus. */ celana: 0.3, kaus: 0.72 };
/** Sedetik di satu tempat. Lumpur hanya hilang kena air; baju hanya mengering kalau tidak sedang kehujanan atau terendam. */
export function nodai(n: Noda, dt: number, p: Pijak): Noda {
  const jalan = p.laju > 0.3, air = p.dalam > 0.05 && p.di !== 'lumpur', kehujanan = !p.teduh && p.hujan > 0.05;
  let { kotor, bawah, atas } = n;
  if (p.di === 'lumpur' && jalan) kotor = Math.min(1, kotor + dt / NODA.menempel);
  else if (p.di === 'tanah' && p.lembap > 0.5 && jalan && kotor < 0.45) kotor = Math.min(0.45, kotor + dt / 9); // tanah becek: cuma sampai telapak
  else if (air) kotor = Math.max(0, kotor - dt / NODA.luntur);
  else if (kehujanan) kotor = Math.max(0, kotor - (dt * p.hujan) / 30);
  const rendam = p.di === 'lumpur' ? p.dalam * 0.6 : p.dalam; // sawah: airnya hanya semata kaki
  if (rendam > NODA.celana) bawah = Math.min(1, bawah + dt / 0.5); if (rendam > NODA.kaus) atas = Math.min(1, atas + dt / 0.5);
  if (kehujanan) { atas = Math.min(1, atas + (dt * p.hujan) / 8); bawah = Math.min(1, bawah + (dt * p.hujan) / 12); }
  else {
    const k = (dt / NODA.kering) * (1 + 0.8 * p.terik) * (p.teduh ? 0.7 : 1);
    if (rendam <= NODA.celana) bawah = Math.max(0, bawah - k); if (rendam <= NODA.kaus) atas = Math.max(0, atas - k);
  }
  return { kotor, bawah, atas };
}
/** Kadar lumpur di satu titik badan. `tinggi` = 0 di telapak, 1 di ubun-ubun. Penuh di kaki dan sandal, habis sebelum lutut. */
export const kadarLumpur = (tinggi: number, kotor: number) => kotor * (1 - halus((tinggi - 0.045) / 0.15));
/** Pengali warna [r, g, b] dan campuran ke cokelat lumpur untuk kadar `k`. */
export const LUMPUR = [0.17, 0.115, 0.075] as const;
/** Kain basah: lebih gelap dan sedikit lebih pekat. Kulit dan sandal tidak ikut. */
export const kaliBasah = (basah: number) => 1 - 0.3 * halus(basah);

// ---------- butir 6: rumput dan padi merunduk ----------
/** Jari-jari rebahnya (m) dan kuatnya menurut laju Farel: yang berdiri diam hanya menyibak sedikit. */
export const REBAH = 0.9;
export const rebah = (laju: number, diTanah: boolean) => (diTanah ? 0.55 + 0.45 * jepit(laju / 3) : 0);

// ---------- butir 16: kucing tidur ----------
/** Jam tidur siang dan tidur malam kucing kampung. */
export const kucingTidur = (jam: number) => (jam >= 10.5 && jam < 15) || jam >= 19.5 || jam < 5;
/** Dari jarak ini (m) kucing yang tidur mengangkat kepala dan menoleh; ia baru bangun kalau Farel benar-benar menghampiri atau berlari ke arahnya. */
export const KUCING_SADAR = 3.4;

// ---------- butir 17: benda kecil yang tertendang ----------
export type Sepakan = 'kaleng' | 'botol' | 'bola';
/** Jari-jari sentuh (m), gesekan (1/detik), lentingan dari tembok, dan laju paling kencang (m/detik). */
export const SEPAK: Record<Sepakan, { r: number; gesek: number; lenting: number; maks: number }> = { kaleng: { r: 0.05, gesek: 2.6, lenting: 0.35, maks: 5.5 }, botol: { r: 0.045, gesek: 3.2, lenting: 0.25, maks: 4.5 }, bola: { r: 0.06, gesek: 1.1, lenting: 0.6, maks: 7 } };
/**
 * Kaki Farel (lajunya vx, vz) menyentuh benda yang letaknya (rx, rz) dari dia: laju baru bendanya, atau null kalau tidak kena.
 * Hanya kena kalau Farel bergerak ke arahnya. Bendanya selalu terlempar lebih cepat dari Farel, jadi tidak pernah terinjak lalu tertembus.
 */
export function tersepak(jenis: Sepakan, rx: number, rz: number, vx: number, vz: number): { x: number; z: number } | null {
  const d = Math.hypot(rx, rz), v = Math.hypot(vx, vz), a = SEPAK[jenis]; if (d > 0.27 + a.r || v < 0.5) return null;
  const nx = d > 1e-4 ? rx / d : vx / v, nz = d > 1e-4 ? rz / d : vz / v, searah = (nx * vx + nz * vz) / v; if (searah < 0.15) return null;
  const ax = nx * 0.45 + (vx / v) * 0.55, az = nz * 0.45 + (vz / v) * 0.55, l = Math.hypot(ax, az) || 1, laju = Math.min(a.maks, v * 1.3 + 0.9);
  return { x: (ax / l) * laju, z: (az / l) * laju };
}
/** Laju sesudah `dt` detik menggelinding; di bawah 0,05 m/detik dianggap berhenti. */
export const gulir = (v: number, dt: number, jenis: Sepakan) => { const k = v * Math.exp(-SEPAK[jenis].gesek * dt) - 0.25 * dt; return k < 0.05 ? 0 : k; };

// ---------- butir 18: angin sebelum hujan ----------
/** `angin` 0..1 dari cuacanya: seberapa cepat dan seberapa lebar daun, rumput, dan bendera bergoyang dibanding hari tenang. */
export const kibar = (angin: number) => ({ laju: 1 + 1.5 * jepit(angin), lebar: 1 + 1.8 * jepit(angin) });

// ---------- butir 19: bel sepeda ----------
/** Yang mendengar bel (m), lama menolehnya (detik), dan putaran kepala paling jauh (rad). */
export const TOLEH_BEL = { jauh: 11, lama: 2.4, maks: 1.2 };
export const dengarDariJauh = (dx: number, dz: number) => Math.hypot(dx, dz) < TOLEH_BEL.jauh;
/** Putaran kepala ke arah (dx, dz) untuk badan yang menghadap `yaw`. Yang di belakang punggung tidak dipaksakan: kepalanya hanya sampai sejauh lehernya. */
export const putarKepala = (dx: number, dz: number, yaw: number, maks = TOLEH_BEL.maks) => jepit(wrap(Math.atan2(dx, dz) - yaw), -maks, maks);

// ---------- butir 20: pintu pagi ----------
/** Pintu rumah dibiarkan terbuka sebentar tiap pagi. `benih` 0..1 membuat tiap rumah punya jamnya sendiri. Malam selalu tertutup. */
export const pintuPagi = (jam: number, benih: number) => { const buka = 6 + benih * 1.1; return jam >= buka && jam < buka + 0.9 + benih * 0.8; };
/** Paling banyak sekian pintu terbuka bersamaan, dan hanya rumah sedekat ini (m), supaya gambarnya tidak bertambah berat. */
export const PINTU_PAGI = { banyak: 2, jauh: 34 };

// ---------- butir 26: Farel menoleh ----------
export interface Menarik { x: number; z: number; /** Orang lebih menarik daripada benda. */ orang: boolean }
export const TATAP = { jauh: 6.5, dekat: 0.7, lebar: 1.75, maks: 1.15, lama: 3.2, jeda: 2.2 };
/** Yang paling menarik di sekitar Farel (di x, z, menghadap `yaw`): dekat, dan tidak di belakang punggung. -1 = tidak ada. Yang sedang ditatap (`kini`) dipertahankan supaya kepalanya tidak bolak-balik. */
export function pilihTatap(calon: readonly Menarik[], x: number, z: number, yaw: number, kini = -1): number {
  let pilih = -1, nilai = Infinity;
  calon.forEach((c, i) => {
    const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - yaw)); if (d > TATAP.jauh || d < TATAP.dekat || a > TATAP.lebar) return;
    const n = d + a * 1.6 - (c.orang ? 1.5 : 0) - (i === kini ? 1.2 : 0); if (n < nilai) { nilai = n; pilih = i; }
  });
  return pilih;
}

// ---------- butir 27: silau ----------
/** Matahari rendah: pagi sesudah terbit dan sore sebelum tenggelam (jam). */
export const matahariRendah = (jam: number) => (jam >= 5.9 && jam < 7.5) || (jam >= 15.9 && jam < 17.5);
/** Farel (menghadap `yaw`) menaungi mata: matahari rendah di depannya (`arah` = arah ke matahari), langit tidak mendung. */
export const silau = (jam: number, yaw: number, arah: number, mendung: number) => matahariRendah(jam) && mendung < 0.35 && Math.abs(wrap(arah - yaw)) < 0.6;

// ---------- butir 28: warga dan cuaca ----------
/** Siang terik: yang berdiri di luar sesekali mengipas dengan tangan. `giliran` = hitungan gerakannya, supaya tidak terus-menerus. */
export const mengipas = (jam: number, giliran: number) => terik(jam) > 0.6 && giliran % 3 === 0;
/** Kipas anyaman hanya dipegang selagi hari hangat. */
export const hangat = (jam: number) => jam >= 9.5 && jam < 16;
/** Hujan di dekatnya (m dari pusat hujan): warga yang di luar pulang berteduh. */
export const berteduh = (hujan: number, jarak: number) => hujan > 0.2 && jarak < 70;
