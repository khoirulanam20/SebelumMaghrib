import { TEMPAT_PETA } from './tempatPeta';
import { wargaDikenal } from './kenalan';
import { MISI, berjalan, kabarPagi, menungguHari } from './misi';
import { SAMPINGAN, bertanda, masihAda, terdengar } from './sampingan';
import { sepedaFarelAda } from './spekSepeda';
import type { GameState } from './state';
import { TAZOS, punyaBuku, jenisTazos } from './tazosAturan';

// Yang sudah dan belum dikerjakan Farel, untuk Buku Tulis. Tanpa Three.js.
// Hanya menghitung isi yang sudah ada di game. Yang belum terbuka tidak disebut namanya dan tidak diberi jumlah.
export interface Bagian { judul: string; /** Berapa yang sudah. */ hitung: string; /** Petunjuk untuk yang belum. */ kata: string[]; beres: boolean }

export function belumLengkap(s: GameState): Bagian[] {
  if (!('turunBus' in s.tamat)) return []; const a: Bagian[] = [], tambah = (judul: string, hitung: string, kata: (string | false)[]) => { const k = kata.filter((q): q is string => !!q); a.push({ judul, hitung, kata: k, beres: !k.length }); };
  // kabar yang belum didengar pagi ini tidak dibocorkan
  const jalan = berjalan(s).filter((id) => !menungguHari(s, id) && kabarPagi(s) !== id), judul = (utama: boolean) => jalan.filter((id) => !!MISI[id].bab === utama).map((id) => `${MISI[id].judul}, belum selesai.`);
  const selesai = (utama: boolean) => Object.keys(s.tamat).filter((id) => id in MISI && !!MISI[id].bab === utama).length;
  tambah('Cerita', `${selesai(true)} selesai`, judul(true));

  const sisa = Object.keys(SAMPINGAN).filter((id) => !(id in s.tamat) && masihAda(s, id)), dengar = terdengar(s), bantu = Object.keys(s.bantuan.beres).length;
  if (selesai(false) || dengar.length || judul(false).length) tambah('Urusan orang', `${selesai(false)} beres`, [...judul(false), ...dengar, !dengar.length && !judul(false).length && !!sisa.length && 'Kayaknya masih ada yang butuh dibantu. Aku harus lihat-lihat.']);
  if (bantu) tambah('Bantu tetangga', `${bantu} kali`, []);

  if ('anakKota' in s.tamat) { const n = wargaDikenal(s).length, rumah = new Set(wargaDikenal(s).flatMap((w) => (w.no === null ? [] : [w.no]))).size; tambah('Kenalan', `${n} orang di ${rumah} rumah`, wargaDikenal(s).some((w) => w.keluarga.some((q) => !q.kenal)) ? ['Masih ada keluarga yang belum kukenal semua.'] : []); }

  const peta = TEMPAT_PETA.filter(([, , misi]) => misi), tahu = peta.filter(([, , misi]) => misi! in s.tamat).length;
  tambah('Tempat', `${tahu} tempat baru di petaku`, [tahu < peta.length && 'Masih ada tempat yang belum kutahu.']);
  if (punyaBuku(s)) { const n = jenisTazos(s); tambah('Keping gambar', `${n} dari ${TAZOS.length} gambar`, [n < TAZOS.length && 'Dari Kriuk, tukar, atau adu.']); }
  if (sepedaFarelAda(s)) tambah('Sepeda', 'Sepeda Bapak, sekarang punyaku', [!bertanda(s, 'belKuno') && 'Belnya belum ada.']);

  const pernah: [boolean, boolean, string][] = [
    ['anakKota' in s.tamat, s.goals > 0, 'Cetak gol di lapangan'], ['pagiMbah' in s.tamat, s.jaga > 0, 'Gantian jaga warung Mbah'], ['temanPertama' in s.tamat, s.layangTahu, 'Bikin layangan dari bambu'],
  ], ada = pernah.filter(([buka]) => buka);
  if (ada.length) tambah('Yang pernah kucoba', `${ada.filter(([, sudah]) => sudah).length} dari ${ada.length}`, ada.filter(([, sudah]) => !sudah).map(([, , t]) => `${t}, belum pernah.`));
  return a;
}
