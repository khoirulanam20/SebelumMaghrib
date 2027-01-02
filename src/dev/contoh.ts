import { AWAL, BAB, MISI, TAMAT, memilih, type Kata, type Misi } from '../game/misi';
import { bolehPilih, ending, tentukan } from '../game/timbangan';
import { PLACES } from '../world/layout';
import { pakaiRak } from '../core/simpan';

// Misi contoh untuk mencoba cabang, timbangan, hari, malam, dan ending. Hanya di mode pengembangan: ?cerita=contoh
// Bobotnya sengaja besar supaya akibatnya terasa dalam tiga hari. Dipakai juga oleh tools/cek-misi.mjs.
const ranggaDiHalte = { Rangga: { x: PLACES.halteKampung.x + 2, z: PLACES.halteKampung.z, yaw: 0 } };
export const CONTOH: Record<string, Misi> = {
  permen: {
    judul: 'Contoh: Permen', bab: 'contoh', hari: 11, buka: () => true, gambar: 'surat',
    catatan: (s) => (memilih(s, 'permen.tantangan', 'tolak') ? 'Aku nggak ngambil permennya. Diejek, tapi biarin.' : 'Permennya enak. Tapi kok perutku nggak enak, ya.'),
    langkah: {
      tantangan: {
        tugas: () => 'Temui Rangga di halte', di: () => 'Rangga', letak: ranggaDiHalte,
        bicara: { Rangga: { kata: [['Rangga', 'Kalau mau ikut geng, ada syaratnya.']], pilih: { tanya: ['Rangga', 'Ambil permen di warung. Berani, nggak?'], opsi: {
          ambil: { teks: 'Ambil diam-diam', bobot: -40, kata: [['Rangga', 'Nah, gitu dong!']] },
          bayar: { teks: 'Bayar sendiri, lalu ngaku nyuri', bobot: -4, kata: [['Rangga', 'Wih, diam-diam berani juga.']] },
          tolak: { teks: 'Nggak mau', bobot: 40, kata: [['Rangga', 'Baru kamu yang berani nolak.']], ke: 'malam' },
        } } } },
      },
      setor: { tugas: () => 'Bawa permennya ke Rangga', di: () => 'Rangga', letak: ranggaDiHalte, bicara: { Rangga: { kata: [['Rangga', 'Mantap. Nanti malam ke pos ronda, ya.']] } } },
      malam: {
        tugas: () => 'Datang ke pos ronda', di: () => 'Pak RT', jam: 18.5, malam: true, letak: { 'Pak RT': { ...PLACES.pakRt, yaw: 0 } },
        bicara: { 'Pak RT': {
          kata: (s) => [['Pak RT', memilih(s, 'permen.tantangan', 'ambil') ? 'Permen Mbah hilang sebungkus. Kamu tahu, nggak?' : 'Kata Mbah, Rangga nyuruh anak-anak ngambil permen. Benar?']],
          pilih: { tanya: ['Pak RT', 'Bapak nggak marah. Bapak cuma mau tahu.'], opsi: { jujur: { teks: 'Cerita yang sebenarnya', bobot: 5, kata: [['Pak RT', 'Terima kasih sudah jujur.']] }, diam: { teks: 'Diam saja', bobot: -5, kata: [['Pak RT', 'Ya sudah. Pulang, sudah malam.']] } } },
        } },
      },
    },
  },
  antar: {
    judul: 'Contoh: Titipan', gambar: 'garam', catatan: 'Titipannya sampai.', buka: () => true,
    tawaran: { dari: 'Mas Yanto', kata: 'Titip garam buat Mbahmu, ya?', terima: 'Oke, Mas' },
    langkah: { antar: { tugas: () => 'Antar titipan ke Mbah', di: () => 'Mbah', bicara: { Mbah: { hadiah: 500, kata: [['Mbah', 'Makasih, ya, Le.']] } } } },
  },
  penentuan: {
    judul: 'Contoh: Hari Penentuan', bab: 'contoh', hari: 12, buka: (s) => 'permen' in s.tamat, gambar: 'bola', catatan: 'Hari ini aku harus milih.',
    langkah: {
      pilih: {
        tugas: () => 'Temui Rangga di lapangan', di: () => 'Rangga',
        bicara: { Rangga: { kata: [], pilih: { tanya: ['Rangga', 'Jadi, kamu ikut siapa?'], opsi: {
          bela: { teks: 'Bela Rizky', kalau: (s) => bolehPilih(s, 'bela'), efek: (s) => tentukan(s, 'bela') },
          ikut: { teks: 'Ikut kamu', kalau: (s) => bolehPilih(s, 'ikut'), efek: (s) => tentukan(s, 'ikut') },
          netral: { teks: 'Nggak ikut siapa-siapa', efek: (s) => tentukan(s, 'netral') },
          damai: { teks: 'Baikan aja, yuk', kalau: (s) => memilih(s, 'permen.tantangan', 'tolak') && memilih(s, 'permen.malam', 'jujur'), efek: (s) => tentukan(s, 'damai') },
        } } } },
      },
      pulang: {
        tugas: () => 'Pamitan sama Mbah', di: () => 'Mbah', hari: 13,
        bicara: { Mbah: { kata: (s): Kata[] => [['Mbah', { olehOleh: 'Ending 1: Pulang Bawa Oleh-oleh.', letnan: 'Ending 2: Letnan.', semuaOrang: 'Ending 3: Teman Semua Orang.' }[ending(s)!]]] } }, lanjut: () => TAMAT,
      },
    },
  },
};
let asli: Record<string, Misi> = {};
export function pasangContoh() {
  asli = { ...MISI };
  for (const id of Object.keys(MISI)) delete MISI[id];
  Object.assign(MISI, CONTOH); BAB.contoh = { nomor: 'Mode pengembangan', judul: 'Misi Contoh' }; Object.assign(AWAL, { day: 11 });
  pakaiRak('bocil.contoh');
}
/** Kembalikan misi yang sebenarnya; dipakai pemeriksa. */
export function lepasContoh() {
  for (const id of Object.keys(MISI)) delete MISI[id];
  Object.assign(MISI, asli); delete BAB.contoh; delete AWAL.day; pakaiRak('bocil.kaleng');
}
