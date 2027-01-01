import type { Pelajaran } from '../ajar';
import type * as THREE from 'three';
import type { Input } from '../../core/input';
import type { Look } from '../../actors/character';
import type { Player } from '../../actors/player';
import type { Villager } from '../../actors/villager';
import type { Dudukan } from '../../actors/rig';
import type { IsiGudang } from '../../world/gudang';
import type { IsiWarung } from '../../world/isiWarung';
import type { P2 } from '../../world/layout';
import type { Hud } from '../../ui/hud';
import type { Chickens } from '../activities';
import type { Ball } from '../bola';
import type { PemancingRizky } from '../mancing';
import type { Pelarian } from '../pelarian';
import type { RumahTejo } from '../rumahTejo';
import type { GameState } from '../state';
import type { Lakon } from '../sutradara';
import type { Pegang } from '../roda';
import type { Pemain } from './tanding';

/** Warga yang ditaruh di dunia. `bebas` = letaknya diatur kegiatan, bukan oleh game. */
export interface Orang { c: Villager; x: number; z: number; yaw: number; pergi?: boolean; /** Arah hadapnya dipegang kegiatan: tidak menoleh sendiri ke pemain. */ patuh?: boolean; /** Berjalan ke titik ini, lalu diam. */ ke?: P2; /** `ke` ditempuh dengan melangkah mundur. */ mundur?: boolean; /** Letaknya sedang diatur kegiatan, jadi tidak dikembalikan ke tempat menurut misinya. */ dipegang?: boolean; /** Jalannya diatur misi: diminta menepi sejauh ini (m) dari sepeda Farel, tidak dipindah dari luar. */ tepikan?: (x: number, z: number) => void; /** Menempel di kendaraan: letak dan arahnya mengikuti `g`. Dengan `dudukan` ia duduk, tanpa itu berdiri. */ tempel?: Tempel }
export interface Tempel { g: THREE.Object3D; di: THREE.Vector3; yaw: number; dudukan?: Dudukan }
/** Benda yang terus bergerak setelah kegiatannya selesai, sampai `update` mengembalikan false. */
export interface Titipan { update(dt: number): boolean; buang(): void }
/** Yang boleh dipakai sebuah kegiatan. */
export interface Dunia {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; s: GameState; hud: Hud; input: Input; player: Player; ball: Ball; chickens: Chickens;
  /** Barang di rak dan meja warung Mbah. */ warung: IsiWarung;
  orang(nama: string): Orang | undefined;
  /** Anak yang sedang di lapangan dan bisa diajak main bola, selain penjaga gawang bambu. */ pemainBola(): Pemain[];
  /** Tambah orang sementara, yang bisa disorot kamera saat berbicara. */
  tamu(nama: string, look: Look, di: P2, yaw: number): Orang;
  pamitkan(nama: string): void;
  /** Rizky yang ikut memancing di dermaga. */
  temanMancing: PemancingRizky;
  /** Mas Yanto yang kabur naik motor. */ pelarian: Pelarian; /** Gudang Mbah dan sepeda Bapak. */ gudang: IsiGudang; /** Jemuran di gang tembus. */ tejo: RumahTejo;
  titip(t: Titipan): void;
  /** Titik ini mungkin sedang tampak di layar. */
  terlihat(q: P2): boolean;
  /** Putar satu cutscene di tengah kegiatan. `opsi` = [nama, tulisan] untuk pilihannya. */
  lakon(l: Lakon, usai: (jawab?: string) => void, opsi?: [string, string][]): void;
  /** Warga yang sedang melihat Farel. */
  saksi(): string[];
  /** Mainan yang sedang dipilih di Roda Mainan. */ pegang(): Pegang;
  /** Kamera meluncur halus dari tempatnya sekarang ke belakang Farel. */
  luncur(): void;
  /** Tutup kegiatan ini tanpa memajukan ceritanya. Mulai lagi kalau pemain kembali. */
  batal(): void;
}
export interface Kegiatan {
  /** Pemain tetap bergerak sendiri dan jam terus berjalan. */
  bebas: boolean;
  /** Roda Mainan dan mainan di tangan tetap bisa dipakai. */ readonly roda?: boolean;
  /** Tetap berjalan selama ada dialog. */
  terus?: boolean;
  update(dt: number): void;
  /** Dipanggil setelah pemain dan warga digerakkan, untuk memasang pose dan benda di tangan. */
  akhir?(dt: number): void;
  /** Kamera sendiri. Mengembalikan false = pakai kamera biasa. */
  kamera?(c: THREE.PerspectiveCamera, lihat: THREE.Vector3, dt: number): boolean;
  /** Cara berhentinya sendiri, misalnya menyerah. null = sedang tidak bisa. Kosong = ditutup begitu saja, untuk kegiatan yang terdaftar di game.ts. */
  readonly berhenti?: (() => void) | null;
  /** Sudut pandang kamera sendiri; kosong = 50. */
  readonly fov?: number;
  /** Jalan raya dikosongkan sebentar. */
  readonly sepi?: boolean;
  /** Pemain sedang naik kendaraan di jalan raya ke arah ini (1 = timur): lajurnya dikosongkan, dan yang berlawanan mengerem kalau dipotong. */
  readonly arah?: 1 | -1;
  /** Titik kuning selama kegiatan ini: ikut titik ini, atau null = disembunyikan. Tidak diisi = tujuan misinya. */
  readonly titik?: P2 | null;
  /** Rasa kencang, 0 sampai 1: kameranya merendah, menjauh, dan melebar. */
  readonly ngebut?: number;
  /** Tombol yang perlu dikenalkan sekarang, kalau pemain belum pernah memakainya. */
  readonly ajar?: Pelajaran;
  /** Tulisan tombol selama pemain bebas bergerak. Diisi (juga null) = tombolnya diurus kegiatan ini. */
  readonly label?: string | null;
  /** Bola sedang dipakai kegiatan ini: `boleh` = tombol oper dan tendang berlaku, `label` = tulisannya. */
  readonly bola?: { boleh: boolean; label: string | null };
  /** Tombol interaksi selama kegiatan `bebas`: tulisannya (`label` null = tidak ada), `redup` = belum waktunya, `use` = yang terjadi saat ditekan. Tanpa `use`, tombolnya dibaca kegiatan ini sendiri. */
  readonly tombol?: { label: string | null; redup?: boolean; use?(): void } | null;
  /** Bola masuk gawang. Mengembalikan false = tulisan "GOOOL!" diurus kegiatan ini, 'lawan' = sama, tapi Farel yang kebobolan. */
  gol?(): void | false | 'lawan';
  /** Bersihkan semua yang ditambahkan ke dunia. */
  tutup(): void;
}
export type Buat = (d: Dunia, usai: (hasil?: string) => void) => Kegiatan;
