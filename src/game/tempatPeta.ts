import { BUDI, DERMAGA, FIELD, HALTE, PASAR, PLACES, PUSAT, TEMPAT, type P2 } from '../world/layout';

/** Nama tempat di peta besar, yang penting lebih dulu: kalau tulisannya bertabrakan, yang belakangan disembunyikan. `misi` = baru tertulis sesudah misinya tamat. */
export const TEMPAT_PETA: [string, P2, misi?: string][] = [
  ['Rumah Mbah', BUDI], ['Warung Mbah', TEMPAT.warung, 'pagiMbah'], ['Lapangan', FIELD, 'anakKota'], ['Pasar Sukamaju', PASAR], ['Balai desa', PUSAT.balai, 'turunBus'], ['Markas', TEMPAT.markas, 'markas'], ['Benteng', TEMPAT.benteng, 'temanPertama'], ['Tempat mancing', DERMAGA.lantai, 'temanPertama'], ['Musala', TEMPAT.musala], ['SD Negeri', PUSAT.sd], ['Warnet', PUSAT.warnet],
  ['Rental Gim', TEMPAT.rental], ['Pos ronda', TEMPAT.pos, 'turunBus'], ['Halte', HALTE], ['Puskesmas', PUSAT.puskesmas], ['TK Melati', PUSAT.tk], ['KUD', PUSAT.kud], ['Rumah Mbah Kakung', PUSAT.engkong], ['Halte pasar', PLACES.halteKota],
];
