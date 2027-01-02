import { walkHeight, type P2 } from '../world/layout';
import { LAYANGAN, mk } from './jalurAturan';
import { rakitLakon as T, tawaran } from './lakonSampingan';
import type { Babak, Kamera, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Side quest menurut jalur: tawarannya dan isi ceritanya.
const m3 = (u: number, y: number, v: number): P3 => { const p = mk(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };

// ---------- Jaga Markas ----------
const TAMU = mk(-0.05, 4.05), F = mk(3.3, 5), K = LAYANGAN.ketahuan, D = mk(2.55, 3.95), ANAK = 'Anak kecil';
/** Ke belakang markas lewat sampingnya, lalu hilang di balik bambu. */
const LEWAT: P2[] = [mk(5.1, 1.9), mk(4.8, -3), mk(3.6, -8.5)];
/** Rangga datang menyusuri tepi kali, dari balik bambu, jadi ia tidak kelihatan sebelum gilirannya. */
const R_DATANG = mk(4.7, 12.2), R_BELOK = mk(6.3, 9.4), R = mk(3.95, 6.9);
const mukaAnak = (lama = 5): Kamera => ({ dari: m3(3.35, 1.12, 4.1), ke: m3(3.5, 1.08, 4.2), lihat: ANAK, naik: -0.1, fov: 38, lama }), mukaFarel = (lama = 5): Kamera => ({ dari: m3(4.5, 1.2, 4.15), ke: m3(4.38, 1.18, 4.25), lihat: 'Farel', naik: -0.1, fov: 38, lama });
const mukaDafa = (lama = 4): Kamera => ({ dari: m3(4.15, 1.22, 3.35), ke: m3(4.0, 1.2, 3.42), lihat: 'Dafa', naik: -0.1, fov: 38, lama });
const luas: Kamera = { dari: m3(4.3, 1.55, 8.3), ke: m3(4.15, 1.5, 7.9), lihat: m3(3.6, 0.72, 4.6), fov: 42, lama: 5 };
/** Kelerengnya sudah dan belum diberikan: anaknya berjalan ke belakang markas, dan Rangga mulai kelihatan dari arah jalan. */
const pergi = (laju: number, babak: Omit<Babak, 'kamera' | 'isyarat'>, lain: Babak['isyarat'] = []): Babak => ({ ...babak, kamera: { dari: m3(2.5, 1.55, 7.6), ke: m3(2.6, 1.5, 7.3), lihat: m3(4.5, 0.7, 3), fov: 46, lama: 4 }, isyarat: [{ siapa: ANAK, klip: null, lihat: null, ke: LEWAT[0], laju }, { t: 3 / laju, siapa: ANAK, ke: LEWAT[1], laju }, { siapa: ['Farel', 'Dafa'], lihat: ANAK }, ...lain] });
const datang: Babak = { lama: 2.6, kamera: { dari: m3(5.75, 1.5, 3.7), ke: m3(5.6, 1.45, 3.85), lihat: m3(3.6, 0.78, 6.1), fov: 50, lama: 8 }, isyarat: [{ siapa: ANAK, ke: LEWAT[2], laju: 1.9 }, { siapa: 'Rangga', ke: R_BELOK, laju: 2.4 }, { t: 1.35, siapa: 'Rangga', ke: R, laju: 2.2, hadap: F }, { t: 0.6, siapa: ['Farel', 'Dafa'], lihat: 'Rangga' }, { t: 0.7, siapa: 'Farel', hadap: R }, { t: 0.9, siapa: 'Dafa', hadap: R }] };
const mukaRangga = (lama = 4): Kamera => ({ dari: m3(3.95, 1.28, 5.25), ke: m3(3.93, 1.26, 5.37), lihat: 'Rangga', naik: -0.1, fov: 38, lama });

export const JALUR_LAKON: Record<string, Lakon> = {
  titipMarkas: T(() => tawaran('Rangga', (k, l) => [
    { siapa: 'Rangga', teks: 'Aku mau pulang bentar. Titip markas, ya.', jeda: 0.3, kamera: { dari: k(l * 0.4, 3.1, 1.75), ke: k(l * 0.45, 2.9, 1.68), lihat: k(l * 0.5, 0, 0.82), fov: 42, lama: 5 }, isyarat: [{ siapa: 'Rangga', klip: 'tunjukBelakang', mood: 'biasa' }] },
    { siapa: 'Farel', teks: 'Dijagain dari siapa?', jeda: 0.2, kamera: { dari: k(l + 0.3, 0.8, 1.15), ke: k(l + 0.15, 0.75, 1.12), lihat: 'Farel', naik: -0.1, fov: 38, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'garuk' }] },
    { siapa: 'Rangga', teks: 'Dari siapa aja. Pokoknya jangan kosong.', jeda: 0.3, kamera: { dari: k(-0.25, 0.75, 1.3), ke: k(-0.1, 0.7, 1.25), lihat: 'Rangga', naik: -0.1, fov: 36, lama: 5 }, isyarat: [{ siapa: 'Rangga', klip: 'pinggang' }] },
    { pilih: true, kamera: { dari: k(l + 0.3, 0.8, 1.15), ke: k(l + 0.1, 0.75, 1.12), lihat: 'Farel', naik: -0.1, fov: 38, lama: 8 }, isyarat: [{ siapa: 'Farel', klip: null, mood: 'biasa' }] },
  ], (k, l) => ({
    ya: [{ siapa: 'Rangga', teks: 'Dafa udah di sana. Aku nggak lama.', jeda: 0.3, kamera: { dari: k(l * 0.45, 3, 1.72), lihat: k(l * 0.5, 0, 0.82), fov: 42, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'senang' }, { siapa: 'Rangga', klip: 'tepuk', tepuk: 'Farel', mood: 'senang' }, { t: 1.5, siapa: 'Rangga', klip: null, tepuk: null }] }],
    nanti: [{ siapa: 'Rangga', teks: 'Ya udah. Kalau sempat aja.', jeda: 0.2, kamera: { dari: k(-0.2, 0.75, 1.3), ke: k(0, 0.7, 1.25), lihat: 'Rangga', naik: -0.1, fov: 36, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'geleng' }, { siapa: 'Rangga', klip: 'angkatBahu', mood: 'biasa' }] }],
  }))),
  jagaMulai: {
    farel: { di: TAMU, hadap: mk(-0.9, 2.3) }, pemeran: { Dafa: LETAK.markas.Dafa }, radio: true, tinggal: ['Dafa'], awal: [{ siapa: 'Dafa', lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', lihat: 'Dafa' }],
    babak: [
      { siapa: 'Dafa', teks: 'Kata Rangga, yang lewat sini harus bayar. Satu kelereng.', jeda: 0.3, kamera: { dari: m3(1.9, 1.35, 5.4), ke: m3(1.75, 1.3, 5.1), lihat: m3(-0.6, 0.86, 3), fov: 42, lama: 5 }, isyarat: [{ siapa: 'Dafa', klip: 'pinggang', hadap: TAMU }, { t: 2, siapa: 'Dafa', klip: 'telunjuk' }] },
      { siapa: 'Farel', teks: 'Kalau nggak punya?', jeda: 0.2, kamera: { dari: m3(-0.95, 1.2, 2.95), ke: m3(-0.85, 1.18, 3.05), lihat: 'Farel', naik: -0.1, fov: 40, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'garuk' }] },
      { siapa: 'Dafa', teks: 'Ya muter. Jauh.', jeda: 0.3, kamera: { dari: m3(0.75, 1.25, 3.75), ke: m3(0.6, 1.2, 3.65), lihat: 'Dafa', naik: -0.1, fov: 38, lama: 4 }, isyarat: [{ siapa: 'Dafa', klip: 'angkatBahu' }, { t: 1, siapa: 'Farel', klip: null }] },
    ],
  },
  anakLewat: {
    farel: { di: F, hadap: K }, pemeran: { [ANAK]: K, Dafa: { ...D, yaw: Math.atan2(K.x - D.x, K.z - D.z) }, Rangga: { ...R_DATANG, yaw: Math.atan2(R_BELOK.x - R_DATANG.x, R_BELOK.z - R_DATANG.z) } }, tinggal: [ANAK, 'Dafa', 'Rangga'],
    awal: [{ siapa: ANAK, mood: 'kaget', lihat: 'Farel' }, { siapa: 'Farel', lihat: ANAK }, { siapa: 'Dafa', lihat: ANAK }],
    babak: [
      { lama: 2.8, kamera: luas, isyarat: [] },
      { siapa: ANAK, teks: 'Bang, aku cuma mau ambil layangan. Jatuhnya di belakang situ.', jeda: 0.3, kamera: mukaAnak(), isyarat: [{ siapa: ANAK, klip: 'tunjuk', mood: 'malu', hadap: F }, { t: 2.4, siapa: ANAK, klip: null }] },
      { siapa: 'Dafa', teks: 'Nggak gratis. Satu kelereng dulu.', jeda: 0.3, kamera: mukaDafa(), isyarat: [{ siapa: 'Dafa', klip: 'lipatTangan', mood: 'biasa' }, { t: 0.4, siapa: ANAK, lihat: 'Dafa' }] },
      { siapa: ANAK, teks: 'Aku cuma punya satu, Bang.', jeda: 0.5, kamera: mukaAnak(6), isyarat: [{ siapa: ANAK, hadap: F, bawa: 'kelereng', klip: 'amati', mood: 'sedih', lihat: null }, { t: 1.6, siapa: ANAK, lihat: 'Farel' }] },
      { pilih: true, kamera: mukaFarel(8), isyarat: [{ siapa: 'Farel', klip: null, mood: 'biasa', lihat: ANAK }, { t: 1.8, siapa: 'Farel', lihat: 'Dafa' }, { t: 3.4, siapa: 'Farel', lihat: ANAK }], tunggu: [{ siapa: 'Farel', klip: 'garuk' }] },
    ],
    cabang: {
      minta: [
        { siapa: 'Farel', teks: 'Aturannya gitu. Siniin.', jeda: 0.2, kamera: mukaFarel(3), isyarat: [{ siapa: 'Farel', lihat: ANAK, klip: 'beri' }] },
        { lama: 2.5, kamera: { dari: m3(3.95, 1.2, 6.95), ke: m3(3.93, 1.15, 6.75), lihat: m3(3.93, 0.7, 4.85), fov: 40, lama: 3 }, isyarat: [{ siapa: ANAK, klip: 'beri', mood: 'sedih', lihat: 'Farel' }, { t: 0.5, siapa: 'Farel', klip: 'terima', sambut: { dari: ANAK, sisi: 'R' } }, { t: 1.3, siapa: ANAK, bawa: null, klip: null }, { t: 1.3, siapa: 'Farel', bawa: 'kelereng', raih: null, klip: null }, { t: 1.7, siapa: ANAK, klip: 'tunduk', lihat: null }] },
        pergi(1.1, { lama: 2.8 }, [{ siapa: ANAK, mood: 'sedih' }]),
        { siapa: 'Dafa', teks: 'Nah, gitu. Gampang, kan?', jeda: 0.4, kamera: mukaDafa(), isyarat: [{ siapa: 'Dafa', klip: 'sorak', mood: 'senang', lihat: 'Farel' }, { siapa: 'Farel', klip: 'amati', lihat: null }] },
        { lama: 2, kamera: mukaFarel(3), isyarat: [{ siapa: 'Farel', klip: 'amati', mood: 'malu', lihat: null }, { t: 1.6, siapa: 'Farel', klip: null }] },
        datang,
        { siapa: 'Dafa', teks: 'Aman! Farel dapat satu kelereng.', jeda: 0.2, kamera: { ...datang.kamera!, geser: 0.4 }, isyarat: [{ siapa: 'Dafa', klip: 'tunjuk', mood: 'senang' }] },
        { siapa: 'Rangga', teks: 'Simpan aja. Itu jatahmu.', jeda: 0.5, kamera: mukaRangga(), isyarat: [{ siapa: 'Rangga', klip: 'angguk', mood: 'senang', lihat: 'Farel' }, { t: 0.8, siapa: 'Farel', bawa: null, klip: null, lihat: 'Rangga' }] },
      ],
      biarkan: [
        { siapa: 'Farel', teks: 'Lewat aja. Simpan kelerengmu.', jeda: 0.2, kamera: mukaFarel(4), isyarat: [{ siapa: 'Farel', klip: 'tunjukBelakang', lihat: ANAK, mood: 'senang' }] },
        { siapa: ANAK, teks: 'Beneran? Makasih, Bang!', jeda: 0.1, kamera: mukaAnak(4), isyarat: [{ siapa: ANAK, mood: 'senang', klip: 'jingkrak', bawa: null, lihat: 'Farel' }] },
        pergi(2.3, { siapa: 'Dafa', teks: 'Lho! Kok nggak disuruh bayar?', lama: 2.4, jeda: 0.3 }, [{ t: 0.5, siapa: 'Dafa', klip: 'kaget', mood: 'kaget' }]),
        datang,
        { siapa: 'Rangga', teks: 'Siapa itu tadi?', jeda: 0.3, kamera: mukaRangga(), isyarat: [{ siapa: 'Rangga', lihat: m3(4.6, 0.6, -4), klip: 'pinggang' }, { t: 1, siapa: 'Rangga', lihat: 'Farel' }] },
        { siapa: 'Farel', teks: 'Anak kecil. Layangannya jatuh.', jeda: 0.6, kamera: { dari: m3(2.75, 1.25, 6.5), ke: m3(2.8, 1.22, 6.38), lihat: 'Farel', naik: -0.1, fov: 38, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'bicaraA', lihat: 'Rangga', mood: 'biasa' }] },
        { siapa: 'Rangga', teks: 'Ya udah. Kalau anak kecil, biarin aja.', jeda: 0.6, kamera: mukaRangga(5), isyarat: [{ siapa: 'Rangga', klip: null, lihat: null }, { t: 1, siapa: 'Rangga', klip: 'angkatBahu', lihat: 'Farel', mood: 'biasa' }, { t: 1.6, siapa: 'Dafa', klip: 'garuk', mood: 'malu' }, { t: 2, siapa: 'Farel', mood: 'senang' }] },
      ],
    },
  },
};
