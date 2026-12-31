import type { Buat } from './jenis';

/** Kegiatan yang belum dibuat: selesai di frame pertamanya. Hapus berkas ini sesudah tidak dipakai. */
export const kosong: Buat = (_, usai) => ({ bebas: false, update: () => usai(), tutup: () => {} });
