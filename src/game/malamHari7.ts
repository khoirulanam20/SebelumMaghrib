import * as THREE from 'three';
import { OPSI_MALAM, disembunyikan, hasilBuTejo, sisaSuap } from './bukuTejo';
import { uangHalus } from '../world/bendaHalus';
import { rakit, silinder } from './kegiatan/benda';
import { BENDA_UTANG } from './kegiatan/bendaUtang';
import type { IntiMalam } from './makan';
import type { GameState } from './state';
import type { Babak, Isyarat, Kamera, P3 } from './sutradara';

// Makan malam hari 7: buku utang ditutup di meja makan. Farel di kiri, Mbah di kanan, bukunya di antara dua piring.
const BU = 1.935, BV = -2.36, UANG: [number, number] = [1.93, -2.66], KALENG: [number, number] = [2.09, -2.69];
/** Rebah di meja: sampulnya ke atas. */
const rebah = (g: THREE.BufferGeometry) => g.translate(0, -0.064, 0).rotateX(-Math.PI / 2).rotateY(Math.PI);

/** Isi percakapannya menurut cara Farel menagih, dan yang masih ia simpan. */
export function malamBuTejo(s: GameState): { inti: IntiMalam; opsi: [string, string][] } {
  const hasil = hasilBuTejo(s) ?? 'kelonggaran', d = disembunyikan(s), rahasia = d.suap || d.bohong, ada = d.suap ? sisaSuap(s) : 0;
  const inti: IntiMalam = ({ meja, k3, suap, depan, berdua, mbah }) => {
    const mesh = (m: THREE.Mesh) => { m.geometry = rebah(m.geometry); return m; };
    const tutup = meja.tambah(mesh(BENDA_UTANG.bukuUtang()), BU, BV, 0.013), buka = meja.tambah(mesh(BENDA_UTANG.bukuTerbuka()), BU, BV, 0.01), pulpen = meja.tambah(rakit([[silinder(0.005, 0.005, 0.12, 0, 0, 0, 8).rotateX(Math.PI / 2), 0x2a57a8]]), BU + 0.15, BV - 0.02, 0.006), kaleng = meja.tambah(BENDA_UTANG.kaleng(), ...KALENG, 0.03);
    const tujuh = meja.tambah(BENDA_UTANG.tujuhRibu(), BU + 0.01, BV, 0.026), suapan = meja.tambah(ada >= 1000 ? mesh(ada >= 2000 ? BENDA_UTANG.duaRibu() : uangHalus([1000])) : rakit([[silinder(0.013, 0.013, 0.003, 0, 0, 0, 14), 0xc9ced2], [silinder(0.012, 0.012, 0.003, 0.03, 0, 0.01, 14), 0xd8b04a]]), ...UANG, 0.006);
    for (const m of [buka, tujuh, suapan]) m.visible = false; kaleng.visible = hasil === 'lunas';
    const lihat = (m: THREE.Mesh, ya: boolean) => () => { m.visible = ya; }, BUKU = k3(BU, 1.06, BV), TEPI = k3(BU - 0.06, 1.06, BV + 0.05), TENGAH = k3(BU + 0.05, 1.065, BV), diUang = k3(UANG[0], 1.06, UANG[1]);
    const dekat = (lama = 5): Kamera => ({ dari: k3(1.93, 1.94, -2.52), ke: k3(1.93, 1.86, -2.5), lihat: k3(BU, 1.03, -2.41), fov: 38, fovKe: 35, lama }) /* dari atas, supaya tidak terhalang kepala mereka */, wajah: Kamera = { ...depan(4)!, dari: k3(1.95, 1.5, -2.95), ke: k3(1.92, 1.48, -2.86), lihat: 'Farel', naik: -0.08, fov: 40, fovKe: 38 };
    const goyang = (t: number): P3 => k3(BU + 0.02 + ((t * 0.04) % 0.05), 1.075 + Math.sin(t * 15) * 0.004, BV + 0.01 + Math.sin(t * 11) * 0.004), hitung = (t: number): P3 => k3(KALENG[0] - 0.06 + Math.sin(t * 5) * 0.035, 1.12 + Math.abs(Math.sin(t * 5)) * 0.03, KALENG[1] + 0.02);
    /** Tangannya berhenti menyuap. */
    const berhenti: Babak = { lama: 1.9, acara: [[0, 'taruhSendok']], kamera: berdua(4), isyarat: [{ t: 1.5, siapa: ['Farel', 'Mbah'], raih: null, raihKiri: null }, { t: 0.9, siapa: 'Farel', lihat: BUKU, mood: 'malu' }] };
    const bukaBuku = (siapa: Isyarat[] = []): Babak => ({ lama: 2.2, kamera: dekat(4), benda: [[0.95, lihat(tutup, false)], [0.95, lihat(buka, true)]], isyarat: [{ siapa: 'Mbah', raihKiri: () => TEPI, lihat: BUKU }, { t: 1.3, siapa: 'Mbah', raihKiri: null }, ...siapa] });
    const tulisCicil: Babak = { lama: 2.8, kamera: dekat(4), benda: [[0.4, lihat(pulpen, false)], [2.55, lihat(pulpen, true)]], isyarat: [{ siapa: 'Mbah', raih: () => k3(BU + 0.15, 1.05, BV - 0.02), lihat: BUKU }, { t: 0.4, siapa: 'Mbah', bawa: 'pulpen', raih: goyang }, { t: 0.6, siapa: 'Farel', lihat: BUKU }, { t: 2.55, siapa: 'Mbah', bawa: null, raih: null }] };
    const makanLagi: Babak = { lama: 3, acara: [[0.35, 'mulaiSuap']], kamera: berdua(4), isyarat: [...suap.map((q) => ({ ...q })), { siapa: ['Farel', 'Mbah'], lihat: null, mood: 'biasa' }] };
    const cerita: Record<typeof hasil, Babak[]> = {
      // Farel mendorong bukunya dan menunjuk barisnya sebelum ditanya
      kelonggaran: [berhenti, { lama: 2, kamera: wajah, isyarat: [{ siapa: 'Farel', lihat: 'Mbah', mood: 'biasa', klip: null, raih: () => k3(BU - 0.05, 1.08, BV + 0.03) }, { t: 0.5, siapa: 'Mbah', lihat: 'Farel' }] },
        bukaBuku([{ t: 0.7, siapa: 'Farel', raih: null, lihat: BUKU }, { t: 1.4, siapa: 'Farel', raih: () => k3(BU - 0.045, 1.065, BV - 0.02) }]),
        { siapa: 'Mbah', teks: 'Bu Tejo, ya... Ya sudah. Dicicil semampunya aja. Makasih udah cerita.', jeda: 0.4, kamera: mbah(6), isyarat: [{ siapa: 'Farel', raih: null, lihat: 'Mbah' }, { siapa: 'Mbah', lihat: BUKU }, { t: 1.6, siapa: 'Mbah', lihat: 'Farel', mood: 'senang' }] }, tulisCicil],
      lunas: [berhenti, bukaBuku([{ t: 0.4, siapa: 'Farel', lihat: 'Mbah' }]),
        { lama: 4, kamera: { dari: k3(1.62, 1.66, -3.1), ke: k3(1.68, 1.62, -3.06), lihat: k3(2.12, 1.2, -2.4), fov: 44, lama: 5 }, isyarat: [{ siapa: 'Mbah', lihat: k3(KALENG[0], 1.1, KALENG[1]), raih: hitung, raihKiri: () => k3(KALENG[0] - 0.14, 1.07, KALENG[1] + 0.1) }, { t: 1.8, siapa: 'Mbah', lihat: BUKU }, { t: 2.5, siapa: 'Mbah', lihat: k3(KALENG[0], 1.1, KALENG[1]) }, { siapa: 'Farel', lihat: k3(KALENG[0], 1.1, KALENG[1]) }, { t: 3, siapa: 'Farel', lihat: BUKU, mood: 'malu' }] },
        { siapa: 'Mbah', teks: 'Lunas? Tapi uangnya kok nggak ada, Le?', jeda: 0.6, kamera: mbah(5), isyarat: [{ siapa: 'Mbah', raih: null, raihKiri: null, lihat: 'Farel', mood: 'biasa' }, { t: 0.8, siapa: 'Farel', lihat: 'Mbah' }] }],
      tagih: [berhenti, { lama: 2.6, kamera: dekat(4), benda: [[1, lihat(tujuh, true)]], isyarat: [{ siapa: 'Farel', bawa: 'tujuhRibu', raih: (t) => k3(BU, 1.075 + 0.1 * Math.max(0, 1 - t / 0.9), BV + 0.02 + 0.08 * Math.max(0, 1 - t / 0.9)), lihat: BUKU }, { t: 1, siapa: 'Farel', bawa: null, raih: () => k3(BU, 1.08, BV + 0.03) }, { t: 1.5, siapa: 'Farel', raih: null }, { t: 1.2, siapa: 'Mbah', lihat: k3(BU + 0.01, 1.05, BV) }] },
        // lipatannya kecil sekali: Mbah menyentuhnya, tidak membukanya
        { lama: 2.3, kamera: { ...dekat(3), fov: 26, fovKe: 22 }, isyarat: [{ siapa: 'Mbah', raihKiri: () => k3(BU + 0.03, 1.075, BV + 0.035), mood: 'sedih' }, { t: 1.7, siapa: 'Mbah', raihKiri: null }] },
        { siapa: 'Mbah', teks: 'Ini uang berasnya, Le.', jeda: 1.1, kamera: mbah(5), isyarat: [{ siapa: 'Mbah', lihat: TENGAH }, { t: 1.4, siapa: 'Mbah', lihat: 'Farel' }, { t: 0.5, siapa: 'Farel', lihat: BUKU, mood: 'sedih' }] }, { lama: 1.8, kamera: wajah, isyarat: [{ siapa: 'Farel', klip: 'tunduk', lihat: null }, { t: 1.6, siapa: 'Farel', klip: null }] }],
    };
    const tidur: Babak[] = [{ lama: 1.6, kamera: berdua(3), isyarat: [{ siapa: ['Farel', 'Mbah'], lihat: null, mood: 'biasa' }] }];
    if (!rahasia) return { babak: [...cerita[hasil], ...(hasil === 'tagih' ? tidur : [makanLagi])] };
    const tanya: Babak[] = [{ siapa: 'Mbah', teks: 'Ada lagi yang mau kamu ceritakan?', jeda: 0.5, kamera: mbah(5), isyarat: [{ siapa: 'Mbah', lihat: 'Farel', mood: 'biasa' }, { siapa: 'Farel', raih: null, lihat: BUKU }, { t: 1.2, siapa: 'Farel', lihat: 'Mbah' }] }, { lama: 0.8, kamera: { ...wajah, lama: 8 }, isyarat: [{ siapa: 'Farel', lihat: BUKU, mood: 'malu' }] }, { pilih: true, tunggu: [{ siapa: 'Farel', lihat: 'Mbah' }] }];
    // uang dari Pak RT yang masih ada ikut ditaruh di meja
    const uangnya: Babak[] = d.suap && ada ? [{ lama: 2.2, kamera: { ...dekat(4), dari: k3(1.93, 1.84, -2.66), ke: k3(1.93, 1.78, -2.64), lihat: k3(1.93, 1.03, -2.55) }, benda: [[1, lihat(suapan, true)]], isyarat: [{ siapa: 'Farel', raih: () => diUang, ...(ada >= 2000 ? { bawa: 'duaRibu' as const } : {}), lihat: diUang }, { t: 1, siapa: 'Farel', bawa: null, raih: () => diUang }, { t: 1.4, siapa: 'Farel', raih: null }, { t: 1.2, siapa: 'Mbah', lihat: diUang }] }] : [];
    return { babak: [...cerita[hasil], ...tanya], cabang: {
      ngaku: [{ siapa: 'Farel', teks: 'Mbah... ada yang belum aku ceritain.', jeda: 0.5, kamera: wajah, isyarat: [{ siapa: 'Farel', lihat: 'Mbah' }] }, ...uangnya, ...(d.bohong ? [tulisCicil] : []), { siapa: 'Mbah', teks: 'Berani ngaku itu lebih mahal dari sepuluh ribu.', jeda: 0.6, kamera: mbah(5), isyarat: [{ siapa: 'Mbah', lihat: 'Farel', mood: 'senang' }, { t: 0.4, siapa: 'Farel', lihat: 'Mbah', mood: 'biasa' }] }, { lama: 2.2, kamera: berdua(3), isyarat: [{ siapa: 'Farel', mood: 'senang' }, { t: 1, siapa: ['Farel', 'Mbah'], lihat: null }] }],
      diam: [{ siapa: 'Farel', teks: 'Udah semua kok, Mbah.', jeda: 0.6, kamera: wajah, isyarat: [{ siapa: 'Farel', lihat: BUKU }] }, { siapa: 'Mbah', teks: 'Ya sudah. Tidur, sudah malam.', jeda: 0.4, kamera: mbah(5), isyarat: [{ siapa: 'Mbah', lihat: 'Farel' }, { t: 1.6, siapa: 'Mbah', lihat: null }] }, ...tidur],
    } };
  };
  return { inti, opsi: rahasia ? Object.entries(OPSI_MALAM).map(([n, o]) => [n, o.teks]) : [] };
}
