import { Kawanan } from '../core/rakit';
import { Bulatan, type Bulat } from '../render/bulatan';
import { Jejak } from '../render/jejak';
import { Udara } from '../render/udara';
import { Imersi } from './imersi';
import { layarPenuh } from '../ui/layarPenuh';
import * as THREE from 'three';
import { Input } from '../core/input';
import { Loop, jedaDunia, mainkan, sfx, suaraDialog } from '../core/audio';
import { buildWorld } from '../world/world';
import { pijakan, pointBlocked, resolveCircle } from '../world/collision';
import type { Rig } from '../actors/rig';
import { DENAH_MBAH, DESA, FISHING, HOUSES, MELATI, NAMA_RUANG, PLACES, TEMPAT, RIVER_WATER, diTapak, keTapak, padaJalan, riverX, walkHeight, terrainHeight, type NamaRuang, type P2 } from '../world/layout';
import { DENAH, KASUR, Ruang, titikRuang } from '../world/ruang';
import { Player, wrap } from '../actors/player';
import { part, type Look, type Pose } from '../actors/character';
import { LAMA_JATUH, Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import { Traffic, motorParkir, tepiJalan, type Kejadian as KejadianJalan } from '../actors/vehicles';
import { MOBIL } from '../actors/bentukKendaraan';
import { KATA_SOPIR, adeganJalan, adeganPuskesmas, diDalam, diRanjang } from './kecelakaan';
import { PulangRusdi } from './pulangRusdi';
import { WaktuGaram, garamTelat } from './antarGaram';
import { sedangMembantu, yangMembantu } from './bantuanAturan';
import { dekatDi } from '../world/jalur.ts';
import { Hud, NARATOR } from '../ui/hud';
import { Menu, type Tuan } from '../ui/menu';
import { tutupJingle } from '../core/jingle';
import { Sentuh } from '../ui/sentuh';
import { dipindahkan, layar, setelan, tulisanTombol } from '../core/setelan';
import { simpan, type Kaleng, type Letak, type Simpanan, type LetakSepeda } from '../core/simpan';
import type { Tunggangan } from '../actors/tunggangan';
import { bolehNaik, letakMuat, sepedaFarelAda } from './spekSepeda';
import { Penabrak } from './penabrak';
import { Mainan } from './mainan';
import { basah, lewatBukaan, memutari, tepi, terpotong } from './rute';
import { menyisih, type Geser, type Halangan } from './sisih';
import { BatasPeta } from './batasPeta';
import { ambang, dalamPintu, depan, sumbuPintu } from './tetanggaTempat';
import { bukaanWarung, diBukaan, diWarung, LAJU, NOMOR, RUMAH, diJalanRaya, rutePindah, type Perjalanan } from './pindah';
import { titikRute } from './rute';
import { SEHARI_HARI, sembunyi as tempatSembunyi, type Tempat } from './tokoh';
import { Penjaja } from './jajan';
import { Cats, Chickens, Crabs, Fishes } from './activities';
import { Sky } from './sky';
import { Suara } from './suara';
import { SuaraKampung } from './suaraKampung';
import { type GameState, MENIT_PER_DETIK, PRICE, SEBUNGKUS, TARUHAN, rupiah } from './state';
import { Ajar } from './ajar';
import { BukaTas } from './bukaTas';
import { BeliWarung } from './beliWarung';
import { Selingan } from './selingan';
import type { LayarDunia } from '../ui/layarChiki';
import { LayarGimbot } from '../ui/layarGimbot';
import { IsiWarung } from '../world/isiWarung';
import { UPAH_JAGA, bisaJaga, stok, total, type Keranjang, type NamaBarang } from './warungAturan';
import { Pegangan } from './pegangan';
import { adaMainan, alasan, gimbotNyala, punya, type Pegang } from './roda';
import { LayarRoda } from '../ui/roda';
import { SEKOTAK, hargaIkan, jualIkan, muat, ukuranIkan } from './tas';
import { BAB, MISI, TOKOH, awalCerita, babKini, belumBeres, berjalan, jamTeks, kabarPagi, kini, langkah, letakTokoh, maju, menahan, menungguHari, mulai, obrolan, opsiTerbuka, pengingat, perluDiingatkan, putuskan, ringkas, sedang, segarkan, tandaDengar, tandaTahu, titikKuning, tawaran, tugasKini, ucap, usai, wargaMisi, type Kabar, type Obrolan, type Tokoh } from './misi';
import { RumahTejo, type AcaraTejo } from './rumahTejo';
import { SAPAAN_TEJO, potongSaku, tutupBuku } from './bukuTejo';
import { malamBuTejo } from './malamHari7';
import { taruhIkan } from './lakonHari7';
import { H as RUMAH_TEJO, IKAN as IKAN_TEJO, TANDA_IKAN, dt as diTejo } from './tejoAturan';
import { bukuDibawa, gudangTerkunci, hasilMarkas, hasilYanto, mbahDiGudang, ojekLibur, suasanaNatal } from './cerita';
import { BACA, Catatan, DENGAR, MEJA_CATATAN, PAMIT, TUNGGU_KABAR } from './kabarPagi';
import { Pelarian } from './pelarian';
import { SEPI } from './pelarianAturan';
import { IsiGudang, type AcaraGudang } from '../world/gudang';
import { Natal } from '../world/natal';
import { TAMU, TamuNatal } from './tamuNatal';
import { kalimatMalam } from './buku';
import { KEGIATAN, type Dunia, type Kegiatan } from './kegiatan';
import { PemancingRizky } from './mancing';
import { BacaBuku } from './bacaBuku';
import { halamanTambahan } from '../ui/bukuTulis';
import { halamanWarga } from '../ui/halamanWarga';
import { halamanCaraMain } from '../ui/halamanCaraMain';
import { halamanBelumLengkap } from '../ui/halamanBelumLengkap';
import { PengambilTas } from './dariTas';
import type { Buat, Titipan } from './kegiatan/jenis';
import { tangkap, type JenisTangkapan } from './kegiatan/tangkap';
import { gendongAyam, sambarAyam } from './kegiatan/gendongAyam';
import { TEMPAT_AYAM } from './ayamAturan';
import { AngkotPembuka, BukuUtang, BuluNempel, Senter, Toples } from './peraga';
import { Kamar } from './kamar';
import { KameraMain } from './kameraMain';
import { KUMPULAN, kataMakan, pilihKalimat, kataAcak } from './pilihan';
import { DEKAT_MEJA, MejaMakan, adeganMakan } from './makan';
import { Letih } from './letih';
import { JejakHonor } from './honor';
import { Riang } from './riang';
import { Perasaan, sesudahGiat, suasana, type Peristiwa } from './senang';
import { NAMA_MAKAN, bersamaMbah, dihangatkan, habiskan, kepanasan, lapar, pakaiTenaga, waktuMakan } from './tenaga';
import { sikap, sikapPakRt } from './kabar';
import { KENAL_TOKOH, kenalan, labelSapa, sebutan } from './kenalan';
import { sekaliSehari, tindakan } from './timbangan';
import { LETAK, ORANG_RUMAH, WARUNG_BUKA, WARUNG_TUTUP, gantiLampu } from './tokoh';
import { TanggaLampu } from './tanggaLampu';
import { JAM_AGEN, TANDA_AGEN, malamAgen } from './lakonAgen';
import { badanDikenalkan, perluPeriksa, saatnyaSenter, sarapanPertama, senterTitipan, tebar, terimaSenter } from './mengajar';
import { DENDA, JAM, akhiriHari, berizin, lewatJam, sembunyi, type Kejadian } from './hari';
import { DUDUK_SORE } from './lakonHari3';
import { LAKON, TITIK_BOLA } from './lakon';
import { OjekKeliling } from './ojekKeliling';
import { dijemput, jalanJemput, ketemuSenter, pulangTelat, tanyaToples } from './lakonMalam';
import { Ball, PelemparBola } from './bola';
import { orangDari } from './warga';
import { Bantuan } from './bantuan';
import { Ketuk } from './ketuk';
import { KetukPintuan } from './ketukPintuan';
import { KetukTamu } from './ketukTamu';
import { Berbagi } from './berbagi';
import { ObrolanLewat } from './obrolanLewat';
import { AjakMain } from './ajakMain';
import { rumahDikenal, teman, type Teman } from './ketukAturan';
import { hiasRumahTeman } from '../world/hiasRumahTeman';
import { TemuanDunia, type AcaraSampingan } from './temuan';
import { adaSiMbah } from './sampinganAturan';
import { hapusTanda } from './sampingan';
import { BolaWarga } from './bolaWarga';
import { Sutradara, type Acara } from './sutradara';
import { Keseharian } from './keseharian';
import { kataRizky, Tanggapan, YANTO_KESAL } from './tanggapan';
import { Tetangga } from './tetangga';
import { DIGAMBAR } from './penjagaTempat';
import { ReaksiWarga } from './reaksiWarga';
import { PENJUAL, masihMarah, sebaran } from './watak';
import { RumahHidup } from '../world/rumahHidup';
import { LewatPintu } from './lewatPintu';
import { BANGUN, MalamCepat, TIDUR } from './gantiHari';
import { Larut } from '../ui/larut';
import { KELUAR_PINTU, MENYELIMUTI, pamitPagi } from './lakonTidur';
import { isiBukuUtang } from './bukuUtang';
import { diselimuti } from './malamAturan';
import { MalamMbah } from './malamMbah';
import { Pemandu, type Panduan, SABAR, TEPI, type Pejalan } from './pemandu';
import { Sapaan } from './sapaan';
import { sebut, type Aku } from './aku';
import { Panggung } from '../ui/panggung';
import { PUTAR_ADEGAN } from './pemeran';

const SIMPAN_TIAP = 60; // detik
/** Anak tambahan di cutscene, dipulangkan setelah tidak terlihat. */
const TENDANG = 'Ketuk: oper, tahan: tendang';
/** Kegiatan yang boleh ditutup di tengah jalan dengan tombol "Berhenti main", dan lama menahannya (detik). */
const BISA_BERHENTI = new Set(['kelereng', 'mainBola', 'latihan', 'tanding', 'sapu', 'ayam', 'jaga', 'pancing', 'siMbah', 'belajar', 'jemuran', 'cariSepi', 'pungutJemuran']), TAHAN_HENTI = 0.9;
const TAMU_LAKON = new Set(Object.values(LAKON).flatMap((l) => Object.keys(l.tamu ?? {})));
/** Roda Mainan terbuka setelah tombolnya ditahan selama ini (detik), dan laju dunia selama itu. */
const TAHAN_RODA = 0.2, LAMBAT = 0.22;
const SAMPAI = 4; // penanda peta hilang kalau pemain sudah sedekat ini (m)
const DI_DALAM = { jarak: 4.2, pitch: 0.1 }; // batas kamera di dalam ruangan
interface Spot { x: number; z: number; r: number; ruang: NamaRuang | null; label: () => string | null; use: () => void; misi?: () => boolean }
/** Tempat yang tidak bisa dimasuki badan orang. */
const padatOrang = (q: P2) => { const g = { x: q.x, z: q.z }; return resolveCircle(g, 0.22) && Math.hypot(g.x - q.x, g.z - q.z) > 0.03; };
export interface Npc extends Pejalan { /** Tempat resminya, selama ia berjalan-jalan kecil di sekitarnya. */ rantau?: P2;  pose: Pose; /** `ke` ditempuh dengan berlari. */ lari?: boolean; /** Sedang mengerjakan sesuatu di depannya: badannya tidak ikut menoleh ke Farel. */ tekun?: boolean; path?: P2[]; /** Titik memutar supaya tidak masuk selokan saat menuju `ke`. */ lewat?: { ke: P2; titik: P2[] }; /** Pergeserannya memutari benda di jalan, dan titik di jalurnya. */ geser?: Geser & { x: number; z: number; di: P2; tuju: P2 }; /** Lama Farel berdiri menghalangi (detik). */ hadang?: number; bicara?: P2; duduk?: number; motor?: boolean; i: number; wait: number; laju?: number;
  /** Sedang berjalan ke tempat berikutnya. */ jalan?: Perjalanan; /** Sedang melewati pintu rumahnya. `tuju` = tempat yang didatangi sesudah keluar; null = masuk. */ pintu?: { no: number; t: number; tuju: Tempat | null; ke: P2 }; /** Badannya terlihat di frame lalu, dan langkahnya menembus bukaan pintu rumah ke-`i`: dari ambang sampai ke balik dinding, atau sebaliknya. */ luar?: boolean; bukaan?: { i: number; t: number; keluar: boolean };
  /** Warga biasa yang bisa disapa. */ sapa?: 'ibu' | 'bapak' | 'anak'; /** Nama tetapnya, untuk yang di luar tujuh warga lama. */ kunci?: string; }
/** Jam warga biasa keluar rumah dan pulang. */
/** Tulisan tombol yang berarti membeli sesuatu: harus turun dari sepeda dulu. */
const BELANJA = /^(Beli|Jual|Jajan|Lihat mainan|Main gim|Main ding dong)/;
const WARGA_KELUAR = 5.5, WARGA_PULANG = 17.9;
/** Lama tulisan "Turun dari..." terlihat sejak mulai naik (detik). */
const KENDARA = 5;
/** Laju melewati pintu rumah, dan ambang semua rumah. */
const LAJU_PINTU = 1.1, AMBANG = HOUSES.map((_, i) => ambang(i));
/** Lama warga menunggu Farel yang menghalangi jalannya sebelum memutarinya (detik). */
const SABAR_HADANG = 2.5;
/** Sama dengan RDR 2: satu hari 48 menit, jadi satu jam di game = 2 menit sungguhan. */
/** Sejak jam ini Mbah sudah di rumah dan bisa menyambut. */
const WARUNG_LEWAT = 17;


export class Game implements Tuan {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 1, 0.12, 1400);
  s = awalCerita(); input: Input; hud: Hud; player: Player; world; sky: Sky; ball: Ball; crabs: Crabs; fishes: Fishes; chickens: Chickens; cats: Cats; traffic: Traffic; ruang: Ruang;
  suara = new Suara(); private suaraKampung: SuaraKampung; mainan!: Mainan; jajan!: Penjaja;
  private npcs: Npc[] = []; private spots: Spot[] = []; private t = 0; private camDist = 5; private marker = new THREE.Group(); private honkT = 0; private jamLalu = this.s.hour;
  /** Tokoh yang bisa disorot kamera saat berbicara. */
  private tokoh: Record<string, Npc> = {};
  private sorot: { siapa: string; pos: THREE.Vector3; lihat: THREE.Vector3 } | null = null; private dekat = 0; private lihat = new THREE.Vector3();
  /** Kegiatan yang sedang dimainkan. */
  private giat: { id: string; k: Kegiatan; /** Kosong = bukan dari daftar KEGIATAN. */ nama?: string } | null = null;
  /** Mbah berkeliling membawa senter mencari Farel. */
  private cari: { t: number; panggil: number; ujung: P2 | null; rute: P2[]; lagi: number; jauh: number } | null = null;
  /** Orang yang sedang diikuti Farel. */
  private pandu: Pemandu | null = null;
  private senter: Senter; private isiWarung: IsiWarung; private toples: Toples; private buku: BukuUtang; private kamar: Kamar | null = null; private meja: MejaMakan | null = null; private malamMbah!: MalamMbah; private letih!: Letih; private angkot: AngkotPembuka | null = null; private titipan: Titipan[] = []; private bulu!: BuluNempel; private sapaan!: Sapaan; private mangkal = motorParkir(0x2b7a5c); private pemancing!: PemancingRizky; private keseharian!: Keseharian; private tetangga!: Tetangga; private reaksi!: ReaksiWarga; private ojek?: OjekKeliling; private tanggapan!: Tanggapan; private rumahHidup!: RumahHidup; private warungTutup = false; /** Yang menggiring bola selama adegan. */ private penggiring: string | null = null; private lawan: string | null = null; private nanti: { t: number; fn: () => void }[] = [];
  private penanda: P2 | null = null; private menu: Menu; private sentuh: Sentuh; private kaleng: Kaleng | null = null; private lama = 0; private sejakSimpan = 0; private tanda = ''; private gagal = false;
  /** Ruang cermin. Selama ada, ruang ini yang digambar dan dunia berhenti. */
  cermin: Panggung | null = null;
  /** Dunia berhenti selama menu jeda terbuka. */
  dijeda = false; /** Dimatikan alat ukur supaya tab yang tersembunyi tidak menghentikan pengukuran. */ bisaJeda = true; private mintaJeda = false; private kunciLagi = false;

  constructor(canvas: HTMLCanvasElement) {
    this.input = new Input(canvas); this.input.yaw = 0.5;
    Kawanan.mata = this.camera.position; this.world = buildWorld(this.scene); this.sky = new Sky(this.scene);
    this.player = new Player(this.scene); this.ruang = new Ruang(this.scene, this.camera, this.player.char.root);
    this.traffic = new Traffic(this.scene); this.crabs = new Crabs(this.scene); this.fishes = new Fishes(this.scene);
    this.chickens = new Chickens(this.scene, TEMPAT_AYAM); this.chickens.terlihat = (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q);
    this.cats = new Cats(this.scene, [[-24.6, -38.2], [-3.4, -28.6]]);
    this.ball = new Ball(this.scene, () => this.goal()); this.ball.hadang = () => this.dekatBola(); this.ball.sesudah = () => this.ajar.pakai(TENDANG);
    this.hud = new Hud(); suaraDialog.lapor = (t) => this.hud.toast(t, 6); this.sentuh = new Sentuh(this.input, this.hud, (tegak) => jedaDunia(tegak || this.dijeda)); this.hud.lepasMouse = () => this.input.lepas(); this.hud.isi = (t) => sebut(t, this.s.aku);
    const cone = part(this.marker, new THREE.ConeGeometry(0.28, 0.5, 4), 0xf7c93e, 0, 0, 0); cone.rotation.x = Math.PI; cone.castShadow = false; this.scene.add(this.marker);
    this.senter = new Senter(this.scene); this.toples = new Toples(this.scene); this.isiWarung = new IsiWarung(this.scene); this.buku = new BukuUtang(this.scene);
    this.mainan = new Mainan(this.scene, this.player, (t, detik) => this.hud.toast(t, detik));
    this.batas = new BatasPeta(this.player, () => this.hud.gumam('Farel', kataAcak(this.s, 'batas'), 3.5));
    this.sutradara = new Sutradara({ scene: this.scene, camera: this.camera, hud: this.hud, input: this.input, farel: this.player, orang: (n) => this.tokoh[n], tamu: (n, look, di, yaw) => this.tamu(n, look, di, yaw), acara: (n, langsung) => this.acara(n, langsung) });
    this.bulu = new BuluNempel(this.scene); this.ajar = new Ajar({ s: () => this.s, hud: this.hud, input: this.input, player: this.player }); this.sapaan = new Sapaan({ farel: this.player, hud: this.hud, nama: (siapa, n) => sebutan(this.s, siapa === 'Warga' ? this.kunciWarga(n as Npc) : siapa) }); this.scene.add(this.mangkal.g); this.pemancing = new PemancingRizky(this.scene, () => this.tokoh.Rizky);
    this.malamMbah = new MalamMbah({ s: () => this.s, farel: this.player, mbah: () => this.tokoh.Mbah, ruang: this.ruang, gumam: (...a) => this.hud.gumam(...a), lampuTeras: (y) => this.rumahHidup.lampu(0, y && (this.s.hour > 17.5 || this.s.hour < 5.6)), pulangkan: () => { if (!this.sutradara.punya('Mbah')) this.taruh(this.tokoh.Mbah, letakTokoh(this.s, 'Mbah')); },
      boleh: () => this.hud.started && this.ruang.aktif === 'rumah' && !this.sutradara.aktif && !this.meja && !this.kamar && !this.cari && !this.celaka && this.pandu?.p.siapa !== 'Mbah' && letakTokoh(this.s, 'Mbah') === SEHARI_HARI.Mbah(this.s) });
    this.rumahHidup = new RumahHidup(this.scene); this.reaksi = new ReaksiWarga({ s: this.s, farel: this.player, sapaan: this.sapaan, kunci: (n) => this.namaNpc(n), boleh: (n) => this.bolehTanggap(n), usir: (n) => this.tetangga.usir(n), berhenti: (n) => this.batalJalan(n), lain: () => this.npcs.filter((n) => n.sapa).map((n) => this.kunciWarga(n)) }); this.ball.kena = (q, laju) => this.reaksi.kenaBola(q as Npc, laju); this.setupNpcs(); this.keseharian = new Keseharian({ scene: this.scene, s: this.s, ball: this.ball, farel: this.player, orang: (t) => this.tokoh[t], letak: (t) => letakTokoh(this.s, t), bebas: (t) => this.leluasa(t), terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q) });
    this.ojek = new OjekKeliling({ scene: this.scene, s: this.s, motor: this.mangkal.g, yanto: () => this.tokoh['Mas Yanto'], bebas: () => !ojekLibur(this.s) && this.leluasa('Mas Yanto'), terlihat: (q) => !this.ruang.aktif && this.terlihat(q), jarakFarel: (q) => Math.hypot(q.x - this.player.pos.x, q.z - this.player.pos.z), pejalan: (q) => { this.traffic.pejalan.push({ x: q.x, z: q.z }); }, lengang: (q) => this.traffic.lengang(q), depan: (q, yaw) => this.traffic.depan(q, yaw) });
    this.pelarian = new Pelarian({ scene: this.scene, motor: this.mangkal.g, santai: this.mangkal.santai, langkah: () => this.s.misi.utangYanto, sembunyi: () => tempatSembunyi(this.s), menuntun: () => (this.pandu?.p.siapa === 'Mas Yanto' ? { ke: this.pandu.ke, diam: this.pandu.diam } : null), yanto: () => this.tokoh['Mas Yanto'], jarakFarel: (q) => Math.hypot(q.x - this.player.pos.x, q.z - this.player.pos.z), terlihat: (q) => { const c = this.camera.position, k = Math.min(1, 40 / (Math.hypot(q.x - c.x, q.z - c.z) || 1)); return this.terlihat({ x: c.x + (q.x - c.x) * k, z: c.z + (q.z - c.z) * k }); }, pejalan: (q) => { this.traffic.pejalan.push({ x: q.x, z: q.z }); }, lengang: (q) => this.traffic.lengang(q) });
    this.rumahTejo = new RumahTejo({ scene: this.scene, s: this.s, farel: this.player, pintu: (i) => this.rumahHidup.buka(i), pamitkan: (n) => this.pamitkan(n), adegan: () => this.sutradara.aktif });
    this.isiGudang = new IsiGudang(this.scene, this.player); this.natal = new Natal(this.scene); this.tamuNatal = new TamuNatal({ s: this.s, farel: this.player, sapaan: this.sapaan, orang: (n) => this.tokoh[n], tamu: (...a) => this.tamu(...a), pamitkan: (n) => this.pamitkan(n), terlihat: (q) => !this.ruang.aktif && this.terlihat(q), toast: (t, d) => this.hud.toast(t, d) }); this.catatan = new Catatan(this.scene);
    this.bolaWarga = new BolaWarga({ s: this.s, ball: this.ball, farel: this.player, tetangga: this.tetangga, orang: () => this.npcs, tokoh: (t) => this.tokoh[t], bebas: (t) => this.leluasa(t) && !obrolan(this.s, t), namaWarga: (n) => (n === this.kiperKecil ? 'Kiper kecil' : this.kunciWarga(n)), ucap: (n, teks) => this.hud.gumam(sebutan(this.s, this.kunciWarga(n)), teks, 3.5),
      boleh: () => this.hud.started && !this.sutradara.aktif && !this.hud.busyFade && !this.ruang.aktif && !this.cari && !this.pandu?.p.bola && !this.giat?.k.bola, luang: () => !this.giat && !this.pandu && !this.cari && !this.sutradara.aktif && !this.sapaan.aktif && !this.hud.blocking });
    this.tanggapan = new Tanggapan({ s: this.s, farel: this.player, ball: this.ball, sapaan: this.sapaan, orang: (t) => this.tokoh[t], pembeli: () => this.npcs.find((n) => n.sapa === 'ibu'), bebas: (t) => this.leluasa(t) });
    this.suaraKampung = new SuaraKampung({ s: this.s, hud: this.hud, farel: this.player.pos, warungBuka: () => !this.warungTutup && this.s.hour >= WARUNG_BUKA && this.s.hour < WARUNG_TUTUP, penjual: (n) => { const o = this.jajan.penjual(n); return o && !this.sapaan.punya(o) ? o : null; }, tukangSayur: () => this.tetangga.berkeliling('Wartini'), pakRt: () => this.tokoh['Pak RT'], diKentongan: () => this.keseharian.diKentongan });
    this.jajan = new Penjaja({ santai: () => !!this.mainan?.santai, scene: this.scene, s: this.s, hud: this.hud, player: this.player, npc: (...a) => { const n = this.npc(...a); n.kunci = Object.entries(PENJUAL).find(([k]) => WARGA[k as keyof typeof WARGA] === a[0])?.[1]; return n; }, obrol: (nama, n, giliran) => { this.sapaan.mulai({ [nama]: n }, giliran, true, true); kenalan(this.s, nama); }, terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q), jalan: { kirim: (n, ke, rumah, laju) => this.kirim(n, ke, rumah, laju), berhenti: (n) => this.batalJalan(n), pintu: (i) => this.rumahHidup.buka(i), siapPintu: (i) => this.siapPintu(i), terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q), sibuk: (n) => this.sutradara.aktif || this.hud.busyFade || !!n.dipegang || !!n.patuh || this.sapaan.punya(n), pejalan: (q) => { this.traffic.pejalan.push(q); }, lengang: (q) => this.traffic.lengang(q), orang: () => this.npcs } });
    this.pulangRusdi = new PulangRusdi({ scene: this.scene, s: this.s, farel: this.player.pos, tambah: (look, di, yaw) => { const n = this.npc(look, di, yaw); n.sapa = 'bapak'; n.kunci = 'Rusdi'; return n; }, lepas: (n) => { this.npcs = this.npcs.filter((q) => q !== n); n.pergi = true; n.c.buang(); }, kirim: (n, ke, rumah, laju) => this.kirim(n, ke, rumah, laju), pintu: (i) => this.rumahHidup.buka(i), terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q), sibuk: (n) => this.sutradara.aktif || this.hud.busyFade || !!n.dipegang || !!n.patuh || this.sapaan.punya(n), lapakKosong: () => !!this.tokoh['Penjual ikan'].pergi, pejalan: (q) => { this.traffic.pejalan.push(q); }, lengang: (q) => this.traffic.lengang(q), depan: (q, yaw) => this.traffic.depan(q, yaw) });
    this.selingan = new Selingan({ terlihat: (q) => !this.ruang.aktif && this.terlihat(q), s: this.s, hud: this.hud, scene: this.scene, player: this.player, orang: (n) => this.dunia.orang(n) as Npc | undefined, dicari: (t) => !!obrolan(this.s, t) || letakTokoh(this.s, t) !== SEHARI_HARI[t](this.s), sepi: (q, r) => !berjalan(this.s).some((id) => { const { di } = tugasKini(this.s, id); return !!di && Math.hypot(di.x - q.x, di.z - q.z) < r; }), bola: this.ball.pos, titik: (q) => void this.spots.push(Object.defineProperties({ ruang: null } as unknown as Spot, Object.getOwnPropertyDescriptors(q))), leluasa: (t) => this.leluasa(t), layar: (buat) => { if (this.tas || this.giat || !this.aman) return; this.sapaan.tutup(); this.berhenti(); this.tas = buat(); }, main: (k, usai) => this.mainkan(k, usai), nanti: (fn) => void this.nanti.push({ t: 0, fn }), senangkan: (q) => this.senangkan(q), periksa: () => this.periksa(), lakon: (l, usai, opsi) => { this.aturTokoh('adegan'); this.sutradara.mulai(l, usai, opsi); } }); this.setupSpots(); this.pasangPenabrak(); this.pasangTemuan(); this.pasangBantuan(); this.pasangKetuk();
    this.input.saatLepas = () => { if (this.hud.started && !this.dijeda) this.mintaJeda = this.kunciLagi = true; };
    addEventListener('visibilitychange', () => { if (document.hidden && this.hud.started) { this.simpanOtomatis(); this.mintaJeda ||= !this.dijeda; } });
    addEventListener('pagehide', () => this.simpanOtomatis());
    this.pegangan = new Pegangan(this.scene, this.player, this.chickens); this.letih = new Letih(this.player); this.riang = new Riang(this.scene, this.player); this.menu = new Menu(this); this.menu.utama(); this.bacaBuku = new BacaBuku(this.player); halamanTambahan('Warga', halamanWarga, { gambar: 'rumah', urutan: 1 }); halamanTambahan('Yang belum lengkap', halamanBelumLengkap, { gambar: 'pensil', urutan: 4 }); halamanTambahan('Cara main', halamanCaraMain, { gambar: 'bola', urutan: 5 }); this.ambil = new PengambilTas(this.player, this.camera, { duduk: () => this.mainan.label === 'Berdiri', sibuk: () => this.jajan.sedangMakan });
  }

  // ---------- simpan, muat, jeda ----------
  get aman() { return this.hud.started && !this.hud.blocking && !this.celaka && !this.cari && (!this.giat || this.giat.k.bebas); }
  mulai(k: Kaleng, d: Simpanan | null, aku?: Aku) {
    const p = this.player, bebas = (q: Letak) => !pointBlocked(q.x, walkHeight(q.x, q.z) + 0.5, q.z);
    this.kaleng = k; layarPenuh();
    if (d) {
      Object.assign(this.s, d.s); this.lama = d.lama; this.penanda = d.penanda; // objeknya tetap sama karena titik interaksi memegang rujukannya
      const taruh = (q: LetakSepeda, b: Tunggangan) => { if (!bebas(q)) return; p.parkBike(q.x, q.z, q.yaw, b); if (q.roboh) p.robohkan(b, q.roboh, 0, true); }; p.aturMilik(sepedaFarelAda(this.s)); if (p.adaMilik) taruh(d.sepeda, p.milik);
      letakMuat(d.sepedaWarga, p.asal, d.pinjam).forEach((q, i) => q && taruh(q, p.warga[i]));
      // peta bisa berubah sejak disimpan: kalau tempatnya sekarang tertutup bangunan, mulai dari rumah
      if (d.ruang) { this.ruang.masuk(d.ruang); p.teleport(d.pemain.x, d.pemain.z); p.yaw = d.pemain.yaw; }
      else if (bebas(d.pemain)) { p.teleport(d.pemain.x, d.pemain.z); p.yaw = d.pemain.yaw; if (d.naik && bolehNaik(this.s, d.pinjam < 0)) p.toggleBike(p.milik); } // yang menaiki sepeda orang diturunkan
      this.input.yaw = p.yaw + Math.PI;
    } else if (this.s.day === 1) { const h = PLACES.halteKota; p.teleport(h.x, h.z); p.yaw = LETAK.ojekPasar.yaw + Math.PI; this.input.yaw = p.yaw + Math.PI; }
    this.jamLalu = this.s.hour; this.honor.lupakan(); this.rasa.lupakan(); this.batalKetuk(); this.aturTokoh(true); this.wargaLangsung(); this.jajan.atur(true); this.aturLapak(true); this.suara.lupakanJam(); jedaDunia(false);
    if (aku) this.s.aku = { ...aku };
    p.char.pakai(this.s.aku); this.menu.tutup(); tutupJingle(); this.hud.mulai(); this.input.aktif = true;
    this.simpanOtomatis();
    if (d && (babKini(this.s) === this.s.bab || !babKini(this.s))) this.hud.toast(ringkas(this.s).tugas, 3.5);
    if (d && dipindahkan.ya) { dipindahkan.ya = false; this.nanti.push({ t: 5, fn: () => this.hud.toast(`Layarnya sekarang lebih bersih. ${layar.sentuh ? 'Ketuk tombol mainan' : `Ketuk ${tulisanTombol('mainan')}`} untuk melihat semuanya, atau pilih HUD Selalu lengkap di Setelan.`, 7) }); }
  }
  simpan() {
    if (!this.kaleng || !this.aman) return false;
    const p = this.player, letak = (b: Tunggangan): LetakSepeda => ({ x: b.root.position.x, z: b.root.position.z, yaw: b.root.rotation.y, ...(b.roboh && { roboh: b.roboh }) }), ok = simpan(this.kaleng, {
      waktu: Date.now(), lama: Math.round(this.lama), s: this.s, naik: p.riding, ruang: this.ruang.aktif, penanda: this.penanda,
      pemain: { x: this.mainan.letak.x, z: this.mainan.letak.z, yaw: p.yaw }, sepeda: letak(p.milik), sepedaWarga: p.warga.map(letak), pinjam: p.riding ? p.warga.indexOf(p.bike) : -1,
    });
    this.sejakSimpan = 0; this.tanda = this.tandaKini();
    return ok;
  }
  private tandaKini() { const s = this.s; return `${JSON.stringify([s.aku, s.misi, s.tamat, s.lacak, s.bab, s.pilih, s.penentuan, s.timbangan, s.hariIni, s.izin, s.buku, s.kenal, s.bantuan, s.sampingan])}/${s.day}/${this.penanda?.x},${this.penanda?.z}`; }
  private simpanOtomatis() {
    if (!this.kaleng || !this.aman) return; // di tengah dialog atau minigame: simpanan terakhir yang dipakai
    if (this.simpan()) { this.gagal = false; this.hud.tersimpan(); }
    else if (!this.gagal) { this.gagal = true; this.hud.toast('Progres gagal disimpan. Penyimpanan browser penuh atau diblokir.', 6); }
  }
  /** Tempat sepeda Farel ditinggalkan. null = belum punya, atau sedang dinaiki. */
  private get letakSepedaku(): P2 | null { const p = this.player, b = p.milik.root.position; return !p.adaMilik || (p.riding && p.bike === p.milik) ? null : { x: b.x, z: b.z }; }
  /** Titik kuning di dunia dan di kedua peta. */
  private get titikTugas(): P2 | null { const q = this.giat?.k.titik; return q !== undefined ? q : titikKuning(this.s, this.player.pos); }
  dataPeta() {
    const p = this.player, q = ringkas(this.s);
    return { dasar: this.hud.petaBesar, tugas: q.tugas, pemain: { x: p.pos.x, z: p.pos.z, yaw: p.yaw }, tujuan: this.titikTugas, sepeda: this.letakSepedaku, penanda: this.penanda, tamat: this.s.tamat, rumah: rumahDikenal(this.s).map((q) => [`Rumah ${q.nama}`, HOUSES[q.no]] as [string, P2]) };
  }
  tandai(p: P2 | null) { this.penanda = p; }
  panggung(a: Aku, bingkai: HTMLElement) { this.tutupPanggung(); return (this.cermin = new Panggung(a, bingkai)); }
  tutupPanggung() { this.cermin?.tutup(); this.cermin = null; }
  gantiAku(a: Aku) { this.s.aku = { ...a }; this.player.char.pakai(a); }
  lacak(id: string) { this.s.lacak = id; }
  private batalRoda() { this.roda.tutup(); this.rodaT = -1; this.input.memilih = false; }
  private jeda(buka: 'jeda' | 'peta' | 'buku' | 'utang' | 'keping' = 'jeda') {
    this.batalRoda(); if (buka !== 'jeda') this.pegangan.sembunyi();
    jedaDunia(true); this.mintaJeda = false; this.dijeda = true; this.kunciLagi ||= this.input.terkunci;
    this.input.lepas(); this.input.aktif = false; buka === 'buku' ? this.bukaBuku() : buka === 'utang' ? this.bukaUtang() : buka === 'keping' ? this.bukaKeping() : this.menu[buka]();
  }
  private bacaBuku: BacaBuku; private bacaUtang: BacaBuku | null = null; private bacaKeping: BacaBuku | null = null; /** Mengeluarkan benda dari tas selama permainan dijeda. */ private ambil: PengambilTas;
  /** Farel mengeluarkan bukunya, halamannya muncul, dan bukunya masuk tas lagi sesudah ditutup. */
  private bukaBuku() {
    const id = berjalan(this.s)[0]; this.bacaBuku.siapkan(id ? MISI[id].gambar : 'rumah', id ? MISI[id].judul : ringkas(this.s).judul);
    this.ambil.buka(this.bacaBuku, () => this.menu.buku(() => { this.menu.tutup(); this.ambil.tutup(() => this.lanjut()); }));
  }
  /** Buku koleksi keping gambar dari tas atau Roda Mainan. */
  private bukaKeping() {
    const b = (this.bacaKeping ??= new BacaBuku(this.player, 0x3f8a5a)); b.siapkan('kelereng', 'Keping Gambar');
    this.ambil.buka(b, () => this.menu.buku(() => { this.menu.tutup(); this.ambil.tutup(() => this.lanjut()); }, 'Keping gambar'));
  }
  /** Buku utang Mbah dari Roda Mainan, dibaca dengan gerakan yang sama seperti Buku Tulis. */
  private bukaUtang() {
    const b = (this.bacaUtang ??= new BacaBuku(this.player, 0x7c2f2c)); b.siapkan('buku', 'Buku Utang');
    this.ambil.buka(b, () => this.menu.utang(isiBukuUtang(this.s), () => { this.menu.tutup(); this.ambil.tutup(() => this.lanjut()); }));
  }
  lanjut() {
    layarPenuh();
    jedaDunia(false); this.menu.tutup(); this.dijeda = false; this.input.aktif = true;
    if (this.kunciLagi) this.input.kunci(); this.kunciLagi = false;
  }

  private npc(look: Look, at: P2, yaw: number, pose: Pose = 'diam', path?: P2[]) {
    const n: Npc = { c: new Villager(look), x: at.x, z: at.z, yaw, pose, path, i: 0, wait: 0 };
    this.scene.add(n.c.root); this.npcs.push(n); return n;
  }
  private setupNpcs() {
    const W = WARGA;
    this.tokoh = {
      ...Object.fromEntries(Object.entries({ Mbah: W.mbah, Rangga: W.rangga, Rizky: W.rizky, Nabila: W.nabila, Dafa: W.dafa, 'Mas Yanto': W.yanto, 'Pak RT': W.pakrt } satisfies Record<Tokoh, Look>).map(([t, look]) => [t, this.npc(look, { x: 0, z: 0 }, 0)])),
      'Mas Penjual': this.npc(W.toko, PLACES.penjualMainan, 0), 'Penjual ikan': this.npc(W.ikan, PLACES.penjagaIkan, 0),
    };
    this.aturTokoh(true);
    this.tetangga = new Tetangga({ s: this.s, farel: this.player, marah: (k) => masihMarah(this.s, k), tambah: (look, di, yaw, sapa, kunci) => { const n = this.npc(look, di, yaw); n.sapa = sapa; n.kunci = kunci; return n; }, lepas: (n) => { this.npcs = this.npcs.filter((q) => q !== n); n.pergi = true; n.c.buang(); }, berangkat: (n, ke, rumah, laju) => this.kirim(n, ke, rumah, laju), berhenti: (n) => this.batalJalan(n), terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q),
      sibuk: (n) => this.reaksi.tahan(n) || this.sutradara.aktif || this.hud.busyFade || !!n.dipegang || !!n.patuh || this.sapaan.punya(n) || this.pelempar.punya(n) || (!!this.giat && !this.giat.k.bebas), pintu: (i) => this.rumahHidup.buka(i), siapPintu: (i) => this.siapPintu(i), lampu: (i, y) => this.rumahHidup.lampu(i, y), warungBuka: () => this.warungBuka,
      jualan: (n) => !!this.jajan?.buka(n), libur: () => yangMembantu(this.s.bantuan.benih, this.s.day), dipakai: (k) => (k === 'Supri' && (!!this.tokoh['Pak Supri'] || this.s.hariIni.includes('tebangBambu'))) || sedangMembantu(this.s, k) || !!this.ketuk?.memakai(orangDari(k)?.nama ?? k) });
    this.anakBola = this.tetangga.orang('anakBola'); this.kiperKecil = this.tetangga.orang('kiperKecil');
    const walk = (look: Look, path: P2[]) => { this.npc(look, path[0], 0, 'jalan', path); };
    walk(W.orangKota, [{ x: 214, z: -4.1 }, { x: 292, z: -4.1 }]);
    walk(W.ibuKota, [{ x: 262, z: -16 }, { x: 262, z: -30.7 }, { x: 238, z: -30.7 }, { x: 261, z: -30.7 }, { x: 261, z: -44 }, { x: 262, z: -30.7 }]);
  }

  private pelarian!: Pelarian; private isiGudang!: IsiGudang; private natal!: Natal; private tamuNatal!: TamuNatal; private catatan!: Catatan; /** Lama menunggu kabar pagi (detik). */ private tungguKabar = 0;
  /** Kabar pagi misi utama: didengar sambil berjalan atau dibaca di meja. Kalau dilewatkan, tugasnya tampil sendiri. */
  private kabarkan(dt: number, bebas: boolean) {
    const s = this.s, id = kabarPagi(s), p = this.player.pos, n = this.tokoh.Mbah, dekat = (q: P2, r: number) => Math.hypot(q.x - p.x, q.z - p.z) < r; this.catatan.atur(kini(s, 'tiba')?.isi.adegan === 'sepedaDijual' && s.hour < WARUNG_TUTUP); if (!id) return void (this.tungguKabar = 0);
    if (!bebas || this.hud.busyFade || this.giat || this.sapaan.aktif) return; const { saat, dari, kata } = MISI[id].kabar!; this.tungguKabar += dt;
    if (saat === 'catatan' ? this.ruang.aktif === 'rumah' && dekat(MEJA_CATATAN, BACA) : saat === 'bangun' ? this.tungguKabar > 2 && s.hour < PAMIT : !this.ruang.aktif && !n.pergi && dekat(n, DENGAR)) { this.tahuKabar(id); return this.hud.gumam(dari, kata!, 6); }
    if (this.tungguKabar > TUNGGU_KABAR) sekaliSehari(s, tandaTahu(id), 0);
  }
  /** Hari 3: Pak RT mengganti lampu jalan sendirian, dan Farel cuma lewat. */
  private tangga = new TanggaLampu(this.scene, (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q));
  private lewatLampu(bebas: boolean) { const s = this.s; this.tangga.atur(s); const n = this.tokoh['Pak RT'], p = this.player.pos; if (bebas && gantiLampu(s) && !n.pergi && Math.hypot(n.x - LETAK.lampuJalan.x, n.z - LETAK.lampuJalan.z) < 0.5 && Math.hypot(n.x - p.x, n.z - p.z) < 8 && sekaliSehari(s, 'lewatLampu', 0)) this.hud.gumam('Pak RT', 'Lampunya mati dari kemarin. Bapak ganti sendiri aja, Dek.', 5); }
  private tahuKabar(id: string) { sekaliSehari(this.s, tandaTahu(id), 0); sekaliSehari(this.s, tandaDengar(id), 0); }
  /** Warga tambahan yang diminta langkah misinya: datang dan pulang di luar pandangan. 'adegan' = hanya yang kurang, langsung di tempatnya. */
  private tamuMisi = new Set<string>();
  private aturWargaMisi(langsung: boolean | 'adegan' = false) {
    const mau = wargaMisi(this.s), dilihat = (q: P2) => !langsung && !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q);
    if (langsung !== 'adegan') for (const t of this.tamuMisi) { const n = this.tokoh[t]; if (n && (t in mau || this.sutradara.punya(t) || dilihat(n))) continue; this.pamitkan(t); this.tamuMisi.delete(t); }
    for (const t in mau) if (!this.tamuMisi.has(t) && !dilihat(mau[t].di)) { this.tamu(t, WARGA[mau[t].look], mau[t].di, mau[t].di.yaw).duduk = mau[t].di.duduk; this.tamuMisi.add(t); }
  }
  private setupSpots() {
    const s = this.s, h = this.hud, add = (p: P2, r: number, label: () => string | null, use: () => void, ruang: NamaRuang | null = null) => this.spots.push({ ...p, r, label, use, ruang });
    /** Titik bicara yang ikut ke mana pun tokohnya pindah, dan hilang kalau orangnya sudah pulang. */
    const orang = (t: Tokoh, r: number, label: () => string | null, biasa: () => void) => {
      const n = this.tokoh[t]; this.spots.push({ get x() { return n.bicara?.x ?? n.x; }, get z() { return n.bicara?.z ?? n.z; }, r, ruang: null, misi: () => !!obrolan(s, t), label: () => (n.pergi || this.pandu?.p.siapa === t || this.ketuk.punya(n) || this.ajak.punya(n) || (this.sapaan.punya(n) && !obrolan(s, t)) ? null : t === 'Dafa' && sedang(s, 'utangBuTejo', 'tungguMalam') ? 'Tanya Rangga di mana' : label()), use: () => this.ngobrol(t, biasa) });
    };
    const geng = () => hasilMarkas(s);
    orang('Mbah', 2.6, () => obrolan(s, 'Mbah')?.o.label ?? (this.saatnyaBuku ? 'Makan malam bareng Mbah' : this.warungBuka ? 'Jajan di warung' : 'Ngobrol sama Mbah'), () => (this.warungBuka && !this.saatnyaBuku ? this.warung() : this.pamit()));
    const diMarkas = (t: Tokoh) => !this.tokoh[t].pergi && Math.hypot(this.tokoh[t].x - PLACES.markas.x, this.tokoh[t].z - PLACES.markas.z) < 6; // yang menjawab harus benar-benar ada di sana
    /** Sapaan biasa: Farel melambai, orangnya langsung menjawab. */
    const sapa = (t: Tokoh, kunci: string, kalimat: string[] = KUMPULAN[kunci as keyof typeof KUMPULAN]) => this.sapaan.mulai({ [t]: this.tokoh[t] }, [this.sapaan.pilih(s, t, kunci, kalimat)]);
    const SORE = 17;
    const menyapa = (t: Tokoh) => () => obrolan(s, t)?.o.label ?? (obrolan(s, t) || KENAL_TOKOH[t](s) ? `Sapa ${t}` : null);
    orang('Rangga', 2, menyapa('Rangga'), () => {
      if (!('markas' in s.tamat)) return sapa('Rangga', 'ranggaAwal');
      if (s.hour >= 18) return sapa('Rangga', 'ranggaMalam');
      if (geng() === 'tolak') return sapa('Rangga', 'ranggaTolak', [...KUMPULAN.ranggaTolak, ...(diMarkas('Rangga') ? ['Tamu boleh duduk. Asal jangan bengong.'] : [])]);
      sapa('Rangga', 'ranggaMarkas', [...KUMPULAN.ranggaMarkas, ...(diMarkas('Rangga') ? ['Duduk mana aja. Anak markas bebas.'] : [])]);
    });
    orang('Dafa', 2, menyapa('Dafa'), () => this.selingan.ajak('Dafa', () => (geng() === 'tolak' ? sapa('Dafa', 'dafaTolak') : 'markas' in s.tamat ? sapa('Dafa', 'dafaMarkas', KUMPULAN.dafaMarkas.filter((k) => !diMarkas('Dafa') || !k.startsWith('Rangga nyuruh'))) : sapa('Dafa', 'dafaAwal'))));
    orang('Rizky', 2, menyapa('Rizky'), () => this.selingan.ajak('Rizky', () => sapa('Rizky', 'rizky', kataRizky(s, this.tokoh.Rizky))));
    orang('Nabila', 1.8, menyapa('Nabila'), () => this.selingan.ajak('Nabila', () => sapa('Nabila', s.hour >= SORE ? 'nabilaSore' : 'nabilaSiang')));
    orang('Mas Yanto', 2.2, () => (this.ojek?.pergi ? null : menyapa('Mas Yanto')()), () => (hasilYanto(s) === 'malu' ? this.sapaan.mulai({ 'Mas Yanto': this.tokoh['Mas Yanto'] }, YANTO_KESAL) : sapa('Mas Yanto', 'yanto')));
    orang('Pak RT', 2, menyapa('Pak RT'), () => { tindakan(s, 'sapa'); if (s.hour >= JAM.khawatir && !berizin(s)) sapa('Pak RT', 'rtMalam', ['Belum pulang juga? Mbahmu nyariin dari tadi.']); else if (gantiLampu(s)) sapa('Pak RT', 'rtLampu', ['Hati-hati lewat sini kalau malam, ya. Sebentar lagi terang lagi.']); else if (sikapPakRt(s) === 'geng') sapa('Pak RT', 'rtGeng', ['Hm. Mau ke mana kamu?']); else sapa('Pak RT', s.hour < 11 ? 'rtPagi' : 'rtSiang'); });
    const ibu = () => this.tokoh['Bu Tejo'], tempatIbu = PLACES.rumah; this.spots.push({ get x() { return (ibu() ?? tempatIbu).x; }, get z() { return (ibu() ?? tempatIbu).z; }, r: 2.4, ruang: null, label: () => (ibu() && sedang(s, 'utangBuTejo', 'tungguMalam') && !this.sapaan.punya(ibu()) ? 'Sapa Bu Tejo' : null), use: () => this.sapaan.mulai({ 'Bu Tejo': ibu() }, SAPAAN_TEJO) });
    add(diTejo(IKAN_TEJO.u, IKAN_TEJO.v + 1), 1.1, () => (sedang(s, 'utangBuTejo', 'tungguMalam') && s.ikan && !s.hariIni.includes(TANDA_IKAN) ? 'Taruh ikan di teras' : null), () => { const taruh = () => { if (s.hariIni.includes(TANDA_IKAN)) return; s.ikan = s.ikan.slice(0, -1); sekaliSehari(s, TANDA_IKAN, 1); this.senangkan('berbagi'); sfx.blip(); }; this.sutradara.mulai(taruhIkan(taruh), taruh); });
    add(TAMU, 2.4, () => this.tamuNatal.label(), () => this.tamuNatal.ucapkan());
    const adaLawan = () => (['Rizky', 'Nabila'] as const).some((t) => { const n = this.tokoh[t]; return !n.pergi && Math.hypot(n.x - PLACES.kelereng.x, n.z - PLACES.kelereng.z) < 5; });
    add(PLACES.kelereng, 2, () => ('temanPertama' in s.tamat && adaLawan() ? `Main kelereng (pasang ${TARUHAN})` : null), () => {
      if (s.kelereng >= TARUHAN) return this.mulaiGiat('', 'kelereng'); const n = this.tokoh.Nabila;
      sfx.fail(); h.toast('Kelerengmu kurang. Beli di warung Mbah atau toko mainan di pasar.', 3.6);
      if (!n.pergi && Math.hypot(n.x - PLACES.kelereng.x, n.z - PLACES.kelereng.z) < 5) this.sapaan.mulai({ Nabila: n }, [{ siapa: 'Nabila', teks: 'Kelerengmu habis? Beli dulu, baru boleh nantang aku.', mood: 'senang' }], false);
    });
    add(PLACES.markas, 2.2, () => ('markas' in s.tamat && diMarkas('Rangga') && diMarkas('Dafa') ? 'Nyalakan radio' : null), () => {
      const dua = { Rangga: this.tokoh.Rangga, Dafa: this.tokoh.Dafa };
      if (geng() === 'tolak') return this.sapaan.mulai(dua, [{ siapa: 'Rangga', teks: 'Ya udah, kamu tamu. Tapi tamu nggak boleh megang radio.' }, { siapa: 'Dafa', teks: 'Cieee, cucu kesayangan Mbah!', mood: 'senang' }]);
      this.sapaan.nyalakanRadio(); this.sapaan.mulai(dua, [{ siapa: 'Rangga', klip: 'angguk', mood: 'senang' }, { siapa: 'Dafa', teks: 'Gedein! Gedein!', klip: 'sorak', mood: 'senang' }, { siapa: 'Rangga', klip: 'angguk', mood: 'senang' }]);
    });
    for (const n of NAMA_RUANG) {
      add(titikRuang(n, DENAH[n].luar), 1.1, () => `Masuk ${n}`, () => this.pindahRuang(n));
      add(titikRuang(n, [0, DENAH[n].D - 0.35]), 0.95, () => (n === 'rumah' && this.tamuKetuk.mengetuk ? 'Buka pintu' : 'Keluar'), () => this.pindahRuang(null), n);
    }
    this.spots.push({ x: PLACES.rumah.x, z: PLACES.rumah.z, r: 2.6, ruang: null, misi: () => this.saatnyaBuku, label: () => (this.saatnyaBuku ? 'Makan malam bareng Mbah' : null), use: () => this.pamit() }); // titik kuningnya di sini
    add(KASUR, 1, () => 'Tidur sampai besok', () => h.ask('Rumah', belumBeres(s).length ? 'Urusan hari ini belum selesai, jadi besok dilanjutkan lagi. Tetap tidur?' : 'Tidur sampai besok pagi?', [{ text: 'Tidur', run: () => this.tidur() }, { text: 'Nanti dulu' }]), 'rumah');
    this.spots.push({ ...DEKAT_MEJA, r: 1, ruang: 'rumah', misi: () => true, label: () => { const m = waktuMakan(s); return m && !this.pandu && !this.cari ? NAMA_MAKAN[m] : null; }, use: () => this.makan() });
    add(PLACES.gudang, 2.2, () => (gudangTerkunci(s) ? 'Buka gudang' : null), () => h.gumam('Mbah', 'Itu isinya barang lama, Le.', 3.5));
    add(PLACES.rental, 1.9, () => (this.tetangga.dijaga('rental') ? `Main gim 30 menit (${rupiah(PRICE.ps)})` : this.s.hour > 20.5 ? 'Rental Gim (sudah tutup)' : 'Rental Gim (belum buka)'), () => !this.tetangga.dijaga('rental') ? h.toast('Yang jaga rental lagi nggak ada.') : this.pay(PRICE.ps, () => h.fade('Main gim... satu ronde lagi... satu ronde lagi...', () => { s.hour += 0.5; h.toast('Menang 3-2 lawan anak gang sebelah!'); })));
    add(PLACES.mancing, 3.2, () => ('temanPertama' in s.tamat && !this.temuan.membawaIkan ? 'Mancing' : null), () => { if (!this.penuh('ikan')) this.mulaiGiat('', 'pancing'); });
    for (const f of FISHING) add(f, 3, () => 'Nangkep ikan', () => this.fish());
    const ride = (to: P2, name: string) => () => {
      if (this.player.riding) return h.toast(`Turun dulu dari ${this.player.bike.jenis}`);
      h.ask('Kenek Angkot', `${name}, ${name}! ${rupiah(PRICE.angkot)} aja, Dek!`, [{ text: `Naik (${rupiah(PRICE.angkot)})`, run: () => this.pay(PRICE.angkot, () => h.fade(`Naik angkot ke ${name}...`, () => { s.hour += 0.25; this.player.teleport(to.x, to.z); this.input.yaw = to.x > 100 ? 0 : Math.PI; })) }, { text: 'Nggak jadi' }]);
    };
    add(PLACES.halteKampung, 2.4, () => 'Naik angkot ke pasar', ride({ x: PLACES.halteKota.x, z: -5 }, 'Pasar'));
    add(PLACES.halteKota, 2.4, () => (sedang(s, 'turunBus', 'ojek') ? null : 'Naik angkot ke kampung'), // hari 1 Mas Yanto sudah menunggu
       ride(PLACES.halteKampung, 'Kampung'));
    add(PLACES.lapakIkan, 2.2, () => { const n = s.ikan.length; return this.tokoh['Penjual ikan'].pergi ? 'Lapak ikan (tutup)' : n ? `Jual ${n} ikan (${rupiah(hargaIkan(s).total)})` : labelSapa(s, 'Penjual ikan'); }, () => this.lapakIkan());
    add(PLACES.tokoMainan, 3.2, () => 'Lihat mainan', () => this.toyShop());
    add(PLACES.dingdong, 3.6, () => `Main ding dong (${rupiah(PRICE.dingdong)})`, () => this.pay(PRICE.dingdong, () => h.timing('Hajar bosnya!', 1.9, 0.16, (ok) => { ok ? sfx.win() : sfx.fail(); h.toast(ok ? 'Tamat! Namamu masuk papan skor' : 'Game over. Koinnya habis...'); })));
    for (const q of this.jajan.titik()) add(q, q.r, q.label, q.use);
    const p = this.player; this.spots.push({ get x() { return p.pos.x + 0.8; }, get z() { return p.pos.z; }, r: 1, ruang: null, label: () => (this.bolaWarga.bisa ? 'Main bola' : null), use: () => this.mulaiGiat('', 'mainBola') }); // ikut Farel, tapi mengalah pada yang ada di dekatnya
  }

  /** Duduk di meja makan rumah Mbah. Mbah ikut kalau sedang di rumah dan tidak dipakai misi. */
  private makan() {
    this.periksa(); const s = this.s, m = waktuMakan(s); if (!m) return; const bersama = sarapanPertama(s) || (bersamaMbah(s, m) && letakTokoh(s, 'Mbah') === SEHARI_HARI.Mbah(s) && letakTokoh(s, 'Mbah') !== LETAK.warung);
    // Mbah masih di luar: layarnya menghitam dulu, baru ia sudah duduk di meja
    if (bersama && !this.hud.busyFade) return this.hud.fade('', () => this.duduk(m, true), 0.5); this.duduk(m, bersama);
  }
  private duduk(m: NonNullable<ReturnType<typeof waktuMakan>>, bersama: boolean) {
    const s = this.s, n = this.tokoh.Mbah;
    const goreng = m === 'malam' && adaSiMbah(s); this.temuan.titipIkan(); this.malamMbah.lepas(); this.mainan.berhenti(); this.sapaan.tutup(); if (bersama) { this.batalJalan(n); Object.assign(n, { tempel: undefined, bicara: undefined, ke: undefined, rantau: undefined, pose: 'diam', duduk: 0.44 }); n.c.dudukan = null; diDalam(n.c.root, true); } this.mbahDiMeja = bersama;
    this.meja = new MejaMakan(this.scene, this.ruang, this.player, bersama ? { rig: n.c } : null, m, goreng);
    const buku = bersama && m === 'malam' && sedang(s, 'utangBuTejo', 'bukuDitutup') && s.hour >= 18 ? malamBuTejo(s) : null;
    const id = kabarPagi(s), kabar = id && m === 'sarapan' && bersama && MISI[id].kabar!.saat === 'sarapan' ? MISI[id].kabar!.kata : undefined; if (kabar) this.tahuKabar(id!);
    this.sutradara.mulai(adeganMakan(m, this.meja, bersama, kataMakan(s, m, { telat: dihangatkan(s), pertama: sarapanPertama(s), bukaSaja: !!buku, sendiri: !bersama }), kabar, buku?.inti), (jawab) => { const beres = () => { habiskan(s, m); if (goreng) hapusTanda(s, 'gorengSiMbah'); s.hour += 0.25; if (bersama && m === 'malam') sekaliSehari(s, 'makanMalam', 1); if (bersama) this.senangkan('makanBareng'); this.beresMeja(); if (buku) this.periksa(tutupBuku(s, jawab)); else this.periksa(); this.simpanOtomatis(); }; if (bersama && !this.hud.busyFade) this.hud.fade('', beres, 0.4); else beres(); }, buku?.opsi);
  }
  private mbahDiMeja = false;
  /** Piringnya dibereskan, dan Mbah kembali ke tempatnya. */
  private beresMeja() {
    this.meja?.tutup(); this.meja = null; this.input.yaw = this.player.yaw + Math.PI; const n = this.tokoh.Mbah; if (!this.mbahDiMeja) return; this.mbahDiMeja = false; if (!this.ruang.aktif) return;
    diDalam(n.c.root, false); this.taruh(n, letakTokoh(this.s, 'Mbah')); n.c.root.rotation.y = n.yaw;
  }

  /** Gambar dunia sekali ke `ke` dari kamera permainan. Diisi main.ts; tanpa itu pindah ruangannya lewat layar gelap. */ potret: ((ke: THREE.WebGLRenderTarget) => void) | null = null;
  readonly larut = new Larut(); private _lewat?: LewatPintu;
  private get adeganPintu() {
    return (this._lewat ??= new LewatPintu({ scene: this.scene, camera: this.camera, farel: this.player, ruang: this.ruang, rumah: this.rumahHidup, potret: (ke) => this.potret!(ke), larut: this.larut,
      tukar: (masuk) => { this.input.yaw = DENAH.rumah.tapak.rot + (masuk ? 0 : Math.PI); this.camDist = masuk ? this.input.dist : 0.9; }, usai: () => { this.hud.tahan = false; } }));
  }
  /** Masuk ke ruangan, atau keluar ke depan pintunya kalau `n` null. */
  private pindahRuang(n: NamaRuang | null) {
    const p = this.player, { ruang, hud } = this, dari = ruang.aktif;
    if (p.riding) return hud.toast(`Turun dulu dari ${p.bike.jenis}`);
    if ((n ?? dari) === 'rumah' && this.potret && !this.adeganPintu.aktif) { hud.prompt(null); hud.tahan = true; this.sapaan.tutup(); return this.adeganPintu.mulai(!!n); }
    hud.fade('', () => {
      const q = DENAH[(n ?? dari)!], ke = diTapak(q.tapak, ...(n ? q.masuk : q.luar));
      n ? ruang.masuk(n) : ruang.keluar();
      p.teleport(ke.x, ke.z); p.yaw = q.tapak.rot + (n ? Math.PI : 0); this.input.yaw = q.tapak.rot + (n ? 0 : 0.5); this.camDist = this.input.dist;
      if (n === 'musala') hud.toast('Sandalnya dilepas dulu, ya');
    });
  }

  private pay(n: number, ok: () => void) {
    if (this.s.money < n) { sfx.fail(); return this.hud.toast('Uang jajanmu kurang'); }
    this.s.money -= n; sfx.coin(); ok();
  }
  private earn(n: number, rincian?: string) { this.s.money += n; sfx.win(); this.hud.toast(rincian ?? `+${rupiah(n)}`, rincian ? 4.5 : undefined); }

  // ---------- misi ----------
  /** Umumkan perpindahan misi, lalu jalankan perpindahan lanjutannya. */
  private periksa(...awal: Kabar[]) {
    const kabar = [...awal, ...segarkan(this.s)], tamat = kabar.find((k) => k.jenis === 'tamat'), baru = kabar.find((k) => k.jenis === 'mulai' && !MISI[k.id].bab);
    if (tamat) { sfx.win(); this.hud.kabar('Tugas selesai', MISI[tamat.id].judul, 'Tercatat di Buku Tulis'); }
    else if (baru) this.hud.kabar('Tugas baru', MISI[baru.id].judul, ringkas({ ...this.s, lacak: baru.id }).tugas);
  }
  /** Obrolan misi lebih dulu, lalu pengingat, lalu tawaran misi sampingan, lalu obrolan biasa. */
  private ngobrol(t: Tokoh, biasa: () => void) {
    const s = this.s, h = this.hud, ada = obrolan(s, t);
    if (ada) return this.jalankan(ada.id, ada.o);
    const ingat = pengingat(s, t); if (ingat && !(t === 'Mbah' && s.misi.utangBuTejo && (!this.warungBuka || !sekaliSehari(s, 'bukuNanti', 0)))) return h.say(ingat); // sekali saja, supaya warungnya tetap bisa dipakai jajan
    const id = tawaran(s, t); if (!id) return biasa();
    const m = MISI[id].tawaran!;
    h.ask(t, m.kata, [{ text: m.terima, run: () => this.periksa(mulai(s, id)) }, { text: 'Nanti ya' }]);
  }
  private jalankan(id: string, o: Obrolan) {
      const s = this.s, h = this.hud; let kata = ucap(o.kata, s);
      if (o.bayar) { if (s.money >= o.bayar) { s.money -= o.bayar; sfx.coin(); } else kata = o.kurang ?? kata; }
      const p = o.pilih; if (!p) return h.say(kata, () => { o.efek?.(s); this.periksa(maju(s, id)); if (o.hadiah) this.earn(o.hadiah); });
      const tanya = () => h.ask(...p.tanya, opsiTerbuka(s, p).map(([nama, q]) => ({ text: q.teks, run: () => {
        const beres = () => { o.efek?.(s); this.periksa(putuskan(s, id, nama, q)); const n = (o.hadiah ?? 0) + (q.hadiah ?? 0); if (n) this.earn(n); };
        q.kata ? h.say(ucap(q.kata, s), beres) : beres();
      } })));
      return kata.length ? h.say(kata, tanya) : tanya();
  }
  /** Orangnya masih di jalan, atau belum sempat berangkat ke tempatnya yang baru. */
  private belumSampai(t: Tokoh) { const n = this.tokoh[t], q = letakTokoh(this.s, t); return !!n.jalan || !!n.pergi || (!!q && Math.hypot(n.x - q.x, n.z - q.z) > 1.5); }
  /** Sesudah side quest, ceritanya tidak langsung menyambar kalau Farel sudah di tempatnya (detik). */ private jedaCerita = 0;
  /** Bagian cerita yang mulai sendiri: obrolan saat pemain sampai, dan kegiatan tanpa tombol. */
  private ceritaJalan() {
    const s = this.s, p = this.player, sampai = (di: P2 | null, r: number) => r === Infinity || (!this.ruang.aktif && !!di && Math.hypot(di.x - p.pos.x, di.z - p.pos.z) <= r);
    const giatSendiri = () => { const k = kini(s, 'kegiatan'); if (k && !k.isi.label && this.ditunda !== k.id + k.isi.nama && sampai(k.di, k.isi.r)) this.mulaiGiat(k.id, k.isi.nama); }; // juga di frame yang sama sesudah cutscene
    const t = kini(s, 'tiba'); if (t?.isi.tunggu && this.belumSampai(t.isi.tunggu) && sampai(t.di, t.isi.r) && sekaliSehari(s, `tunggu:${t.isi.tunggu}`, 0)) this.hud.toast(`${t.isi.tunggu} masih di jalan. Tunggu sebentar.`, 4);
    if (t && (t.isi.r === Infinity || this.jedaCerita <= 0 || t.id === menahan(s)) && !this.temuan.menyerahkan && (!this.pandu || (this.pandu.sampai && !this.pandu.berbicara) || this.mendahului) && !(t.isi.tunggu && this.belumSampai(t.isi.tunggu)) && sampai(t.di, t.isi.r)) {
      const { id, isi } = t, lanjut = () => { isi.efek?.(s); this.periksa(maju(s, id)); if (isi.adegan && isi.hadiah) this.earn(isi.hadiah, isi.rincian?.(this.s)); if (isi.adegan && !this.hud.blocking) giatSendiri(); };
      if (isi.gumam) { const [siapa, teks] = ucap(isi.kata, s)[0]; this.hud.gumam(siapa, teks, 5); return lanjut(); }
      if (p.riding) return p.naikTurun(); // mengerem, menurunkan standar, lalu turun: adegannya baru mulai sesudah itu
      this.lepasPandu(); this.aturTokoh('adegan'); this.mainan.berhenti();
      if (!isi.adegan) return this.jalankan(id, isi);
      const opsi = isi.pilih ? opsiTerbuka(s, isi.pilih) : [];
      return this.putar(typeof isi.adegan === 'function' ? isi.adegan(s) : isi.adegan, (jawab) => {
        const q = opsi.find(([n]) => n === jawab); if (!q) return lanjut();
        isi.efek?.(s); this.periksa(putuskan(s, id, ...q)); const n = (isi.hadiah ?? 0) + (q[1].hadiah ?? 0); if (n) this.earn(n);
      }, opsi.map(([n, q]) => [n, q.teks]), isi.r !== Infinity);
    }
    giatSendiri();
  }
  /** Pasang atau lepas orang yang memandu jalan, mengikuti langkah misinya. */
  private aturPandu() {
    const k = this.hud.started && !this.sutradara.aktif ? kini(this.s, 'pandu') : null; if (this.pandu?.p === k?.isi) return;
    this.lepasPandu(); const n = k && this.tokoh[k.isi.siapa]; if (n) this.pandu = this.buatPandu(k.isi, n, k.isi.kataLain?.(this.s) ?? k.isi.kata);
  }
  private buatPandu(isi: Panduan, n: Npc, kata: Panduan['kata']) {
    return new Pemandu(isi, n, { farel: this.player, hud: this.hud, sisih: (g, p, hx, hz, dt, sisa) => this.sisih(n, g, p, hx, hz, dt, sisa), raya: (kini, muka, sabar) => { const { traffic: t } = this; if (diJalanRaya(kini).di) { t.pejalan.push({ x: kini.x, z: kini.z }); return false; } if (!diJalanRaya(muka).di) return false; if (t.ditempati(muka) || (!sabar && !t.lengang(muka, true))) return true; t.pejalan.push(muka); return false; } }, kata);
  }
  /** Farel sudah jauh meninggalkan orang yang diikuti, yang tujuannya sudah jelas: tidak perlu ditunggu di sana. */
  /** Anak yang biasa main di lapangan, ikut main 2 lawan 2. */ private anakBola!: Npc; /** Penonton yang jadi kiper tim Farel. */ private kiperKecil!: Npc;
  private get mendahului() { const n = this.pandu?.p.bola && this.tokoh[this.pandu.p.siapa]; return !!n && Math.hypot(n.x - this.player.pos.x, n.z - this.player.pos.z) > 20; }
  /** Tokoh yang dituju mungkin masih di jalan: tandanya ikut orangnya. */
  private sedangJalan(di: P2 | null): P2 | null { if (di) for (const t of TOKOH) { const n = this.tokoh[t], q = n?.jalan?.ke; if (q && (q === di || q.bicara === di)) return n; } return di; }
  private lepasPandu() { this.pandu?.tutup(); this.pandu = null; }
  /** `id` kosong = main ulang di luar misi. */
  private mulaiGiat(id: string, nama: keyof typeof KEGIATAN) {
    if (this.giat) return; this.hud.prompt(null); this.mainan.berhenti(); this.aturWargaMisi('adegan'); if (nama !== 'tanding' && nama !== 'mainBola' && nama !== 'cariSepi' && nama !== 'siMbah' && nama !== 'cariKeping' && nama !== 'ajarKeping' && nama !== 'jagaMarkas' && !((nama === 'belajar' || nama === 'kejar') && this.terlihat(this.tokoh.Rizky))) this.aturTokoh('adegan'); // yang menonton berjalan ke pinggir selagi mainnya mulai
    const k = KEGIATAN[nama](this.dunia, (hasil) => {
      this.tutupGiat(); if (id) this.periksa(usai(this.s, id, hasil)); const rasa = sesudahGiat(nama, hasil, !!id, this.adaTeman(8)); if (rasa) this.senangkan(rasa);
      if (id && !this.hud.blocking && !this.hud.busyFade) this.ceritaJalan(); // cutscene yang menyambung mulai di frame yang sama
      if (nama === 'jaga' && hasil === 'kembalikan') this.hud.toast('Kembaliannya pas. Uang lebihnya sudah balik.', 2.6);
    });
    this.giat = { id, k, nama }; this.ditunda = '';
  }
  /** Tombol "Berhenti main": ditahan sebentar, lalu kegiatannya ditutup. Di dalam misi, langkahnya bisa dimulai lagi di tempatnya. */
  private aturBerhenti(dt: number, boleh: boolean) {
    const g = this.giat, cara = g?.k.berhenti, ada = boleh && !!g && cara !== null && (!!cara || (!!g.nama && BISA_BERHENTI.has(g.nama)));
    if (!ada || !this.input.held('berhenti')) this.tahanHenti = ada ? 0 : -1; else if (this.tahanHenti >= 0) this.tahanHenti += dt; // tombol yang masih ditekan sejak sebelumnya tidak dihitung
    this.hud.berhenti(ada, Math.max(0, Math.min(1, this.tahanHenti / TAHAN_HENTI))); if (this.tahanHenti < TAHAN_HENTI) return;
    this.tahanHenti = -1; const teman = this.adaTeman(8); if (cara) cara(); else { const { id, nama } = g!; this.tutupGiat(); this.sutradara.mulaiLuncur(); if (id) this.ditunda = id + nama; }
    if (teman && !this.hud.pembicara) this.hud.gumam('Farel', 'Udahan dulu, ya!', 2.2);
  }
  private tahanHenti = 0; /** Kegiatan misi yang baru dihentikan: tidak mulai sendiri, tapi ditawarkan. */ private ditunda = '';
  /** Tasnya penuh: ditawari mengeluarkan sesuatu dulu. */
  private penuh(jenis: JenisTangkapan) {
    if (muat(this.s, jenis)) return false;
    sfx.fail(); this.hud.ask('', `Tasmu penuh, ${jenis}nya nggak muat.`, [{ text: 'Buka tas', run: () => this.nanti.push({ t: 0, fn: () => this.bukaTas() }) }, { text: 'Nanti saja' }]); return true;
  }
  /** Buka tas di tempat, kalau badannya sedang bebas. */
  private bukaTas() {
    const p = this.player, { x, z } = p.pos; if (this.tas || !this.aman || this.hud.busyFade || this.sutradara.aktif || this.sapaan.aktif || this.pandu?.berbicara || p.aksi || p.kendali || this.mainan.aktif || !!this.giat) return;
    if (p.riding) { if (p.speed > 0.6) return this.hud.toast('Berhenti dulu', 2); } // di atas sepeda yang berhenti hanya isinya yang tampil
    else if (p.pos.y < walkHeight(x, z) - 0.05 || p.pos.y > walkHeight(x, z) + 0.12 || terrainHeight(x, z) < RIVER_WATER) return this.hud.toast(p.pos.y > walkHeight(x, z) + 0.12 ? 'Mendarat dulu' : 'Keluar dari air dulu');
    const kali = riverX(z) - x, tepi = Math.sign(kali) * 2.2, air = !this.ruang.aktif && terrainHeight(x + tepi, z) < RIVER_WATER - 0.05 ? { x: tepi, z: 0 } : null;
    this.ajar.bisa('tas'); this.berhenti();
    this.tas = new BukaTas({ scene: this.scene, camera: this.camera, s: this.s, player: p, jajan: this.jajan, air, periksa: () => this.periksa(), chiki: () => this.nanti.push({ t: 0, fn: () => this.selingan.chiki() }), baca: (apa) => this.nanti.push({ t: 0, fn: () => this.jeda(apa) }), gimbot: () => this.nanti.push({ t: 0, fn: () => this.pegang('gimbot') }), sepeda: this.temuan.dekatSepeda, pasangBel: () => this.temuan.belKeSepeda() });
  }
  /** Dunia berhenti untuk layar yang memakai badan Farel dan kameranya. */
  private berhenti() {
    const p = this.player; this.batalRoda(); this.pegangan.sembunyi(); this.hud.prompt(null); this.kunciLagi ||= this.input.terkunci; this.input.lepas(); this.input.aktif = false; jedaDunia(true); p.speed = 0; p.char.sambungkan = true;
  }
  private tas: BukaTas | BeliWarung | LayarDunia | null = null; private selingan!: Selingan;
  /** Kegiatan kecil di luar misi, tidak lewat daftar KEGIATAN. */
  private bantuan!: Bantuan;
  /** Side quest yang ditemukan sendiri. */ private temuan!: TemuanDunia;
  private pasangTemuan() {
    this.temuan = new TemuanDunia({ scene: this.scene, s: this.s, hud: this.hud, player: this.player, sapaan: this.sapaan, pemancing: this.pemancing, orang: (n) => this.tokoh[n], sorot: (n, o) => { this.tokoh[n] = o; }, tambah: (look, di, yaw) => this.npc(look, di, yaw), terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q), punya: (n) => this.sutradara.punya(n), pintu: (i) => this.rumahHidup.buka(i),
      titik: (q) => void this.spots.push(Object.defineProperties({ ruang: null, misi: () => true } as unknown as Spot, Object.getOwnPropertyDescriptors(q))), putar: (l, usai, opsi) => this.putar(l, usai, opsi), periksa: (...k) => this.periksa(...k) });
  }
  /** Pekerjaan kecil dari warga. */
  private pasangBantuan() {
    const p = this.player, badan = (nama: string) => this.npcs.find((n) => orangDari(this.namaNpc(n) ?? '')?.nama === nama);
    this.bantuan = new Bantuan({
      scene: this.scene, s: this.s, hud: this.hud, player: p, chickens: this.chickens, mainan: this.mainan, sapaan: this.sapaan, motor: this.mangkal.g, badan, sorot: (nama, n) => { this.tokoh[nama] = n; }, tamu: (...a) => this.tamu(...a), pamitkan: (n) => this.pamitkan(n), terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q),
      sepi: (q, r) => !berjalan(this.s).some((id) => { const { di } = tugasKini(this.s, id); return !!di && Math.hypot(di.x - q.x, di.z - q.z) < r; }), leluasa: (t) => this.leluasa(t) && !obrolan(this.s, t), sibuk: () => !!this.giat, main: (k, usai) => this.mainkan(k, usai), hentikan: () => this.tutupGiat(),
      penunjuk: (q) => { const n = this.npcs.find((n) => (n.sapa === 'ibu' || n.sapa === 'bapak') && !n.pergi && Math.hypot(n.x - q.x, n.z - q.z) < 2); return n ? { n, kunci: this.kunciWarga(n) } : null; },
      titik: (q) => void this.spots.push(Object.defineProperties({ ruang: null, misi: () => true } as unknown as Spot, Object.getOwnPropertyDescriptors(q))), nanti: (fn) => void this.nanti.push({ t: 0, fn }), bukaPintu: (i) => this.rumahHidup.buka(i), bayar: (n, rincian) => { this.earn(n, rincian); this.periksa(); },
      antarPasar: (gelap) => this.hud.fade('Diantar Mas Yanto ke pasar...', () => { gelap(); this.s.hour += 0.25; p.teleport(PLACES.halteKota.x, -5); this.input.yaw = 0; }),
    });
  }
  /** Mengetuk rumah warga, dan mengajak teman main dari rumahnya. */
  private ketuk!: Ketuk; private ajak!: AjakMain;
  private tamuKetuk!: KetukTamu; private pintuan!: KetukPintuan;
  private pasangKetuk() {
    const { s } = this, p = this.player, badan = (nama: string) => this.npcs.find((n) => orangDari(this.namaNpc(n) ?? '')?.nama === nama), titik = (q: object) => void this.spots.push(Object.defineProperties({ ruang: null } as unknown as Spot, Object.getOwnPropertyDescriptors(q)));
    const terpakai = (t: Teman) => !!obrolan(s, t) || !!tawaran(s, t) || this.pandu?.p.siapa === t || this.sutradara.punya(t) || letakTokoh(s, t) !== SEHARI_HARI[t](s) || berjalan(s).some((id) => { const l = langkah(s, id); return !!l && (t in (l.letak ?? {}) || JSON.stringify(l, (_, v) => (typeof v === 'function' ? String(v) : v)).includes(t)); });
    hiasRumahTeman(this.scene);
    this.ajak = new AjakMain({ s, scene: this.scene, hud: this.hud, player: p, sapaan: this.sapaan, orang: (t) => this.tokoh[t], pandu: (isi, n) => this.buatPandu(isi, n, isi.kata), terpakai, cerita: () => berjalan(s).some((id) => MISI[id].bab && !menungguHari(s, id)), main: (k, usai) => this.mainkan(k, usai), sibuk: () => !!this.giat || this.sutradara.aktif || this.hud.busyFade, terputus: () => !!this.ruang.aktif || this.sutradara.aktif || this.hud.busyFade || !!this.pandu, terlihat: (q) => !this.ruang.aktif && this.terlihat(q), senang: () => this.senangkan('mainBareng'), titik });
    this.ketuk = new Ketuk({
      s, hud: this.hud, player: p, sapaan: this.sapaan, ajak: this.ajak, badan: (nama) => (teman(nama) ? this.tokoh[nama] : this.tetangga.badanTetap(nama)),
      diDalam: (nama) => { const t = teman(nama), n = badan(nama); if (t) { const q = this.tokoh[t]; return !!q.pergi && !q.luar && !q.bukaan && !q.pintu && !q.dipegang && !letakTokoh(s, t); } return (!n || !!n.pergi) && !sedangMembantu(s, nama) && !this.pintuan?.diLuar(nama) && this.tetangga.diRumah(nama); },
      tambah: (look, di, yaw, kunci) => { const n = this.npc(look, di, yaw); n.kunci = kunci; return n; }, lepas: (n) => { this.npcs = this.npcs.filter((q) => q !== n); n.pergi = true; n.c.buang(); }, siapPintu: (i) => this.siapPintu(i), pintu: (i) => this.rumahHidup.buka(i), main: (k, usai) => this.mainkan(k, usai), nanti: (fn) => void this.nanti.push({ t: 0, fn }),
      sepi: (q, r) => !this.giat && !this.cari && !this.pandu && !this.sutradara.aktif && !this.hud.busyFade && !berjalan(s).some((id) => { const { di } = tugasKini(s, id); return !!di && Math.hypot(di.x - q.x, di.z - q.z) < r; }),
      dimana: (t) => { const q = letakTokoh(s, t); return q === LETAK.mancing || q === LETAK.dermaga ? 'kali' : q === LETAK.benteng.Nabila || q === LETAK.benteng.Rizky ? 'benteng' : q === LETAK.mainBola[t] ? 'lapangan' : 'lain'; },
      terputus: () => !!this.ruang.aktif || this.sutradara.aktif || this.hud.busyFade, gelap: (teks, fn) => this.hud.fade(teks, fn), titik,
    });
    this.pasangKetukLanjut();
    this.pasangBerbagi(); this.obrolanLewat = new ObrolanLewat({ s, hud: this.hud, farel: this.player.pos, tetangga: this.tetangga });
  }
  /** Ketuk rumah tahap 4 dan 5: teman yang mengetuk rumah Mbah, dan pekerjaan kecil dari balik pintu. */
  private pasangKetukLanjut() {
    const { s } = this, umum = { s, hud: this.hud, player: this.player, sapaan: this.sapaan, nanti: (fn: () => void) => void this.nanti.push({ t: 0, fn }) };
    this.tamuKetuk = new KetukTamu({ ...umum, ajak: this.ajak, orang: (t) => this.tokoh[t], dalam: () => this.ruang.aktif === 'rumah', sibuk: () => !!this.giat || !!this.meja || !!this.kamar || !!this.cari || !!this.pandu || this.sutradara.aktif || this.hud.blocking || this.hud.busyFade || !this.hud.started, cerita: () => berjalan(s).some((id) => MISI[id].bab && !menungguHari(s, id)) });
    this.pintuan = new KetukPintuan({ ...umum, scene: this.scene, ketuk: this.ketuk, tetangga: this.tetangga, tambah: (look, di, yaw, kunci) => { const n = this.npc(look, di, yaw); n.kunci = kunci; return n; }, lepas: (n) => { this.npcs = this.npcs.filter((q) => q !== n); n.pergi = true; n.c.buang(); }, kirim: (n, ke, laju) => this.kirim(n, ke, ke, laju), siapPintu: (i) => this.siapPintu(i), pintu: (i) => this.rumahHidup.buka(i), main: (k, usai) => this.mainkan(k, usai),
      terlihat: (q) => !this.ruang.aktif && !this.hud.busyFade && this.terlihat(q), sibuk: () => !!this.giat || this.sutradara.aktif || this.hud.busyFade || !!this.ruang.aktif, senang: () => this.senangkan('berbagi'), titik: (q) => void this.spots.push(Object.defineProperties({ ruang: null } as unknown as Spot, Object.getOwnPropertyDescriptors(q))) });
  }
  private berbagi!: Berbagi; private obrolanLewat!: ObrolanLewat;
  /** Berbagi jajan dengan teman dan warga yang di dekat Farel. */
  private pasangBerbagi() {
    const { s } = this; this.berbagi = new Berbagi({ s, hud: this.hud, player: this.player, sapaan: this.sapaan, jajan: this.jajan, tetangga: this.tetangga, teman: (t) => { const n = this.tokoh[t]; return KENAL_TOKOH[t](s) && this.leluasa(t) && !obrolan(s, t) && !tawaran(s, t) && !n.tempel && !n.ke && !this.ketuk.punya(n) && !this.ajak.punya(n) && !this.tamuKetuk.punya(n) ? n : null; },
      main: (k, usai) => this.mainkan(k, usai), nanti: (fn) => void this.nanti.push({ t: 0, fn }), senang: () => this.senangkan('berbagi'), periksa: () => this.periksa(), titik: (q) => void this.spots.push(Object.defineProperties({ ruang: null } as unknown as Spot, Object.getOwnPropertyDescriptors(q))) });
  }
  /** Semua yang sedang keluar karena diketuk atau diajak kembali ke kesehariannya. */ private batalKetuk() { this.ketuk.batal(); this.ajak.batal(); this.tamuKetuk.batal(); this.pintuan.batal(); }
  private mainkan(buat: Buat, usai: (hasil?: string) => void) { if (this.giat) return; this.hud.prompt(null); this.mainan.berhenti(); this.giat = { id: '', k: buat(this.dunia, (h) => { this.tutupGiat(); usai(h); }) }; }
  /** Satu frame selama tasnya terbuka: hanya Farel dan kameranya yang bergerak. */
  private langkahTas(dt: number) {
    const p = this.player; p.terpaku = true; p.update(dt, null, this.input.yaw); if (this.tas!.update(dt)) { if (this.ruang.aktif) this.ruang.update(this.sky.malam, this.sky.cakrawala, p.pos, this.sky.sun.castShadow); return; }
    this.tas!.buang(); this.tas = null; jedaDunia(false); this.input.aktif = true; if (this.kunciLagi) this.input.kunci(); this.kunciLagi = false; this.sutradara.mulaiLuncur();
  }
  private tangkap(jenis: JenisTangkapan, di: THREE.Vector3, besar: number, dapat: () => void) {
    if (this.giat) return; this.hud.prompt(null); this.mainan.berhenti(); this.giat = { id: '', k: tangkap(this.dunia, () => this.tutupGiat(), { jenis, di, besar, isi: jenis === 'yuyu' ? this.s.kepiting % SEKOTAK.yuyu : this.s.ikan.length % SEKOTAK.ikan, dapat: () => { sfx.coin(); dapat(); this.periksa(); } }) };
  }
  private tangkapAyam(i: number) { this.mainkan(sambarAyam(i), (h) => { if (h === 'dapat') return this.mainkan(gendongAyam(i, () => this.bantuan.serahAyam(i)), (h) => this.bantuan.ayamLepas(i, h)); this.hud.toast('Kabur! Tunggu sampai ia mematuk, baru sambar.', 3); }); }
  private tutupGiat() { this.giat?.k.tutup(); this.giat = null; this.camDist = Math.min(this.camDist, 3); }
  /** Jemuran, sandal, dan pintu rumah di gang tembus. */ private rumahTejo!: RumahTejo;
  private get dunia(): Dunia {
    const { scene, camera, s, hud, input, player, ball, chickens } = this;
    return { scene, camera, s, hud, input, player, ball, chickens, warung: this.isiWarung, orang: (n) => (n === 'Anak bola' ? this.anakBola : n === 'Kiper kecil' ? this.kiperKecil : /^Warga \d$/.test(n) ? this.npcs.filter((q) => q.sapa)[+n.slice(6)] : this.tokoh[n] ?? this.npcs.find((q) => q.kunci === n)), pemainBola: () => this.bolaWarga.serahkan(), tamu: (n, look, di, yaw) => this.tamu(n, look, di, yaw), pamitkan: (n) => this.pamitkan(n), temanMancing: this.pemancing, pelarian: this.pelarian, gudang: this.isiGudang, tejo: this.rumahTejo, titip: (t) => void this.titipan.push(t), terlihat: (q) => this.terlihat(q), lakon: (l, usai, opsi) => this.sutradara.mulai(l, usai, opsi), saksi: () => this.saksi(), luncur: () => this.sutradara.mulaiLuncur(), batal: () => this.tutupGiat(), pegang: () => this.pegangan.kini };
  }
  private tamu(nama: string, look: Look, di: P2, yaw: number) { this.pamitkan(nama); this.tetangga.singkirkan(nama.replace(/^(Pak|Bu) /, '')); const n = this.npc(look, di, yaw); n.c.root.rotation.y = yaw; return (this.tokoh[nama] = n); }
  private pamitkan(nama: string) { const n = this.tokoh[nama]; if (!n) return; n.c.root.removeFromParent(); this.npcs = this.npcs.filter((q) => q !== n); delete this.tokoh[nama]; }

  // ---------- cutscene dan kamera dialog ----------
  /** Bab baru: putar adegannya, lalu tampilkan kartunya. Ditandai setelah selesai, jadi kalau game ditutup di tengah jalan adegannya diulang. */
  private bukaBab() {
    const id = babKini(this.s); if (!this.kaleng || !this.aman || this.ruang.aktif || !id || id === this.s.bab) return;
    const bab = BAB[id], usai = () => { this.s.bab = id; this.hud.kartu(bab.nomor, bab.judul); };
    bab.adegan ? this.putar(bab.adegan, usai) : usai();
  }
  private waktuGaram = new WaktuGaram();
  putar(nama: string, usai: (jawab?: string) => void, opsi: [string, string][] = [], /** Farel berjalan ke tempatnya dulu. */ datang = false) {
    if (nama === 'garam' && garamTelat(this.s)) nama = 'garamTelat';
    this.lepasPandu(); this.aturTokoh('adegan'); this.aturWargaMisi('adegan'); datang && !this.ruang.aktif ? this.sutradara.datang(LAKON[nama], usai, opsi) : this.sutradara.mulai(LAKON[nama], usai, opsi);
  }
  /** Yang sedang lewat dan belum terlihat dipindah ke ujung jalannya, supaya tidak ikut di depan kamera. */
  private sepikan(di: P2, r: number) { for (const q of this.npcs) if (q.sapa && q.path && Math.hypot(q.x - di.x, q.z - di.z) < r && !this.terlihat(q)) { const l = (p: P2) => Math.hypot(p.x - di.x, p.z - di.z); q.i = q.path.reduce((a, p, i, s) => (l(p) > l(s[a]) ? i : a), 0); q.x = q.path[q.i].x; q.z = q.path[q.i].z; } }
  /** Kejadian di dunia selama adegan. `langsung` = adegannya dilewati, jadi hanya hasil akhirnya. */
  private acara(n: Acara, langsung: boolean) {
    const { ball } = this, bola = TITIK_BOLA;
    if (n === 'angkotDatang' && !langsung) { this.angkot?.buang(); this.angkot = new AngkotPembuka(this.scene); const k = this.tokoh.Kernet; if (k) k.tempel = { g: this.angkot.g, di: new THREE.Vector3(0.74, 0.34, -0.02), yaw: Math.PI / 2 - 0.35 }; }
    if (n === 'angkotPergi') { if (langsung) { this.angkot?.buang(); this.angkot = null; this.pamitkan('Kernet'); } else this.angkot?.pergi(); }
    if (n === 'cabutBulu') this.bulu.cabut(); if (n === 'yantoKabur') this.pelarian.kabur(langsung); else this.pelarian.acara(n, langsung); if (n === 'warungTutup') this.papan = true; if (n.startsWith('gudang')) this.isiGudang.acara(n as AcaraGudang, langsung, this.tokoh.Mbah); if (n === 'yantoMogok') this.sepikan(SEPI, SEPI.r);
    if (n === 'taruhSendok') this.meja?.taruhSendok(); if (n === 'bukuKepingAmbil') this.selingan.keping.ambil(); if (n === 'bukuKepingEmas') this.selingan.keping.ambilEmas(); if (n.startsWith('tejo')) { if (n === 'tejoKetuk' || n === 'tejoPintuBuka') this.sepikan(RUMAH_TEJO, 17); this.rumahTejo.acara(n as AcaraTejo, langsung); }
    if (n === 'tidur') { if (this.ruang.aktif !== 'rumah') this.ruang.masuk('rumah'); this.kamar?.tutup(); this.kamar = new Kamar(this.scene, this.player); } if (n === 'selimut') this.kamar?.tarikSelimut(); if (n === 'selimuti') this.kamar?.selimuti(); if (n === 'rebah' && !langsung) { this.kamar?.tutup(); this.kamar = new Kamar(this.scene, this.player); this.kamar.rebah(); } if (n === 'pulas') (this.tidurAgen ?? (() => this.sleep('', 0, langsung ? 'singkat' : 'kasur')))(); if (n === 'malamTurun') this.kamar?.turun(true); if (n === 'malamBangun') this.kamar?.lepasMalam(); if (n === 'terasLihat') this.ruang.keluar(); if (n === 'terasDengar') this.ruang.masuk('rumah'); if (n === 'dudukDiKasur') this.kamar?.bangkit(); if (n === 'turunKasur') this.kamar?.turun(); if (n === 'bangun') { this.kamar?.tutup(true); this.kamar = null; }
    if (n === 'sore') { // hari ketiga: keduanya sudah duduk di depan benteng, dan mataharinya sudah rendah
      const { Rizky, Farel, jam } = DUDUK_SORE, o = this.tokoh.Rizky; this.s.hour = Math.max(this.s.hour, jam); this.jamLalu = this.s.hour; Object.assign(o, { x: Rizky.x, z: Rizky.z, ke: undefined }); o.c.root.position.set(o.x, walkHeight(o.x, o.z), o.z); this.player.teleport(Farel.x, Farel.z);
    }
    if (n === 'tudungBuka') this.meja?.angkatTudung(); if (n === 'mulaiSuap') this.meja?.mulaiSuap();
    if (n === 'bukuBuka') this.buku.buka(); if (n === 'bukuTutup') this.buku.tutup(); if (n === 'bukuAmbil') this.buku.ambil(); if (n === 'bukuSelip') this.buku.selip(langsung); if (n === 'bukuHilang') this.buku.hilang();
    if (n === 'kePuskesmas') this.kePuskesmas(); if (n === 'dariPuskesmas') this.dariPuskesmas(); if (n === 'plester') this.s.hariIni.push('celaka');
    if (n.startsWith('karso') || n.startsWith('laci') || n.startsWith('kacamata') || n === 'joranSatu') this.temuan.acara(n as AcaraSampingan, langsung);
    if (n === 'bolaKeFarel') ball.gulir(bola.balaiDari, bola.balaiKe, langsung ? 0.01 : 1.5);
    if (n === 'bolaDigiring') this.penggiring = 'Dafa';
    if (n === 'bolaDiRangga') { this.penggiring = null; ball.taruh(bola.rangga.x, bola.rangga.z); }
    if (n === 'bolaDigulirkan') { if (langsung) ball.taruh(PLACES.bola.x, PLACES.bola.z); else { sfx.guncang(0.4); ball.gulir(bola.rangga, PLACES.bola, 2); } }
  }
  /** Geser kamera ke samping pemain dan lawan bicaranya. Kalau tempatnya sempit, kamera biasa dipakai. */
  private kameraDialog(dt: number) {
    const siapa = this.hud.pembicara, p = this.player, c = this.camera, sendiri = siapa === 'Farel' || siapa === NARATOR;
    if (!siapa) this.lawan = null; else if (!sendiri) this.lawan = siapa; else if (!this.lawan || !this.tokoh[this.lawan]) this.lawan = this.terdekat();
    const n = siapa && this.lawan && (!this.ruang.aktif) ? this.tokoh[this.lawan] : undefined, kunci = siapa === 'Farel' ? 'Farel' : siapa === NARATOR ? this.sorot?.siapa ?? this.lawan : siapa;
    if (n && kunci !== this.sorot?.siapa) this.sorot = this.cariSorot(kunci!, n);
    const aktif = !!n && !!this.sorot;
    if (n && !p.riding && Math.hypot(n.x - p.pos.x, n.z - p.pos.z) < 9) p.yaw += wrap(Math.atan2(n.x - p.pos.x, n.z - p.pos.z) - p.yaw) * Math.min(1, dt * 8);
    this.dekat = Math.max(0, Math.min(1, this.dekat + (aktif ? dt : -dt) * 2.2));
    if (!this.sorot) return;
    if (!this.dekat) { this.sorot = null; return; }
    const e = this.dekat * this.dekat * (3 - 2 * this.dekat); c.position.lerp(this.sorot.pos, e); this.lihat.lerp(this.sorot.lihat, e);
  }
  /** Tokoh terdekat yang bisa jadi lawan bicara Farel. */
  private terdekat() {
    const p = this.player.pos; let nama: string | null = null, dekat = 6;
    for (const [t, n] of Object.entries(this.tokoh)) { const d = n.pergi ? 99 : Math.hypot(n.x - p.x, n.z - p.z); if (d < dekat) { dekat = d; nama = t; } }
    return nama;
  }
  private cariSorot(siapa: string, n: Npc) {
    const p = this.player.pos, dx = n.x - p.x, dz = n.z - p.z, l = Math.hypot(dx, dz); if (l > 6 || l < 0.1) return null;
    const b = siapa === 'Farel' ? -1 : 1, ux = (dx / l) * b, uz = (dz / l) * b, mx = (p.x + n.x) / 2, mz = (p.z + n.z) / 2, y = p.y + 1.1, jauh = 2.3 + l * 0.45, c = this.camera.position;
    const calon = [1, -1].map((s) => ({ x: mx - uz * s * jauh * 0.82 - ux * jauh * 0.57, z: mz + ux * s * jauh * 0.82 - uz * jauh * 0.57 })).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
    for (const q of calon) {
      let bebas = true;
      for (let t = 0.1; t <= 1.05 && bebas; t += 0.08) bebas = !pointBlocked(mx + (q.x - mx) * t, y + 0.35 * t, mz + (q.z - mz) * t);
      if (bebas) return { siapa, pos: new THREE.Vector3(q.x, Math.max(y + 0.4, walkHeight(q.x, q.z) + 0.6), q.z), lihat: new THREE.Vector3(mx + ux * l * 0.15, y - 0.05, mz + uz * l * 0.15) };
    }
    return null;
  }
  private get warungBuka() { const n = this.tokoh.Mbah; const q = n.rantau ?? n; return !n.pergi && q.z === LETAK.warung.z && q.x === LETAK.warung.x; }
  private warung() {
    if (!bisaJaga(this.s)) return this.belanja();
    this.hud.ask('Mbah', pilihKalimat(this.s, 'warungSambut', KUMPULAN.warungTanya), [{ text: 'Beli jajan', run: () => this.nanti.push({ t: 0, fn: () => this.belanja(true) }) }, { text: `Bantu jaga warung (upah ${rupiah(UPAH_JAGA)})`, run: () => this.nanti.push({ t: 0, fn: () => this.mulaiGiat('', 'jagaRutin') }) }, { text: 'Lihat-lihat aja' }]);
  }
  private belanja(disapa = false) {
    const s = this.s; if (this.tas || this.giat || !this.warungBuka) return; this.sapaan.tutup(); this.mainan.berhenti(); this.berhenti();
    this.tas = new BeliWarung({ scene: this.scene, camera: this.camera, s, player: this.player, isi: this.isiWarung, mbah: this.tokoh.Mbah, makan: this.jajan.sedangMakan, disapa, orang: this.npcs, usai: (k: Keranjang) => { if (k.esLilin) this.jajan.makan('esLilin'); this.periksa(); if (total(k) >= PRICE.esLilin) this.kembalian(); this.selingan.beli(k); } });
  }
  /** Sekali sehari Mbah salah menghitung kembalian. */
  private kembalian() {
    const s = this.s, h = this.hud, LEBIH = 500; if (s.day < 3 || !sekaliSehari(s, 'salahHitung', 0)) return;
    h.ask('', `Kembaliannya kelebihan ${rupiah(LEBIH)}. Mbah sudah sibuk lagi dengan kaleng kerupuknya.`, [
      { text: 'Mbah, ini kelebihan', run: () => { tindakan(s, 'kembalikanUang'); h.say([['Mbah', 'Walah, iya. Mata Mbah ini, lho. Makasih, ya, Le.']]); } },
      { text: 'Simpan saja', run: () => { tindakan(s, 'simpanUang'); s.money += LEBIH; h.say([['', 'Kamu masukkan ke saku. Bunyinya seperti lebih keras dari biasanya.']]); } },
    ]);
  }
  private beliKelereng(siapa: 'Mbah' | 'Mas Penjual', minta: string, jawab: string) {
    if (!muat(this.s, 'kelereng', SEBUNGKUS)) return this.hud.toast('Tasmu penuh. Keluarkan sesuatu dulu.', 3);
    if (this.s.money < PRICE.kelereng) return this.pay(PRICE.kelereng, () => {});
    this.sapaan.mulai({ [siapa]: this.tokoh[siapa] }, [{ siapa: 'Farel', teks: minta, mood: 'senang' }, { siapa, teks: jawab, mood: 'senang', saat: () => this.pay(PRICE.kelereng, () => { this.s.kelereng += SEBUNGKUS; this.hud.toast(`Dapat ${SEBUNGKUS} kelereng`); }) }, { siapa: 'Farel', klip: 'angguk', mood: 'senang' }], true, true);
  }
  /** Satu-satunya pembeli ikan. Harganya sudah tertulis di tombol, jadi jual belinya lewat obrolan. */
  private lapakIkan() {
    const s = this.s, N = 'Penjual ikan', n = this.tokoh[N]; if (n.pergi) return this.hud.toast('Los ikan buka lagi besok pagi.', 3); kenalan(s, N);
    if (!s.ikan) return this.sapaan.mulai({ [N]: n }, [{ siapa: N, teks: 'Kalau dapat ikan, bawa ke sini, ya. Yang besar Bapak bayar paling mahal.', mood: 'senang' }, { siapa: 'Farel', klip: 'angguk', mood: 'senang' }], true, true);
    const { basi, penuh } = hargaIkan(s);
    this.sapaan.mulai({ [N]: n }, [{ siapa: 'Farel', teks: 'Pak, aku mau jual ikan!', mood: 'senang' }, { siapa: N, teks: basi ? 'Lho, ini ikan dari kemarin, ya? Bapak bayar separuh, ya, Dek.' : penuh ? 'Ikannya sudah banyak hari ini, Dek. Sisanya murah, nggak apa-apa?' : 'Wah, ikannya segar-segar! Sini, Bapak timbang dulu.', mood: basi ? 'biasa' : 'senang' },
      { siapa: N, teks: 'Nih, uangnya. Hitung dulu, jangan sampai kurang.', mood: 'senang', saat: () => { if (s.ikan) { this.earn(jualIkan(s)); this.periksa(); } } }, { siapa: 'Farel', klip: 'angguk', mood: 'senang' }], true, true);
  }
  private aturLapak(langsung = false) { const n = this.tokoh['Penjual ikan'], tutup = this.s.hour < 6 || this.s.hour >= 16.5; if (!!n.pergi !== tutup && (langsung || !this.terlihat(n))) n.pergi = tutup; }
  private toyShop() {
    const s = this.s, h = this.hud, nama = sebutan(s, 'Mas Penjual'), kelereng = { text: `Kelereng ${SEBUNGKUS} butir (${rupiah(PRICE.kelereng)})`, run: () => this.beliKelereng('Mas Penjual', 'Kelerengnya lima, Mas!', 'Siap, lima butir! Awas, jangan sampai menggelinding.') };
    kenalan(s, 'Mas Penjual');
    if (s.mainan && 'temanPertama' in s.tamat) return h.ask(nama, 'Mobil balapnya dirawat, ya. Baterainya jangan lupa dicopot.', [kelereng, { text: 'Lihat dulu' }]);
    if (s.mainan) return h.say([[nama, 'Mobil balapnya dirawat, ya. Baterainya jangan lupa dicopot.']]);
    h.ask(nama, `Mobil balap 4WD, tinggal satu! Mau?‖ (${rupiah(PRICE.mainan)})`, [
      { text: `Beli (${rupiah(PRICE.mainan)})`, run: () => {
        if (!muat(s, 'mainan')) return h.toast('Tasmu penuh. Keluarkan sesuatu dulu.', 3); if (s.money < PRICE.mainan) return h.say([[nama, 'Uangnya belum cukup, Dek. Ikan laku dijual di los ikan, lho.']]);
        this.pay(PRICE.mainan, () => { s.mainan = true; this.periksa(); sfx.win(); h.toast('Dapat mobil balap!'); });
      } }, ...('temanPertama' in s.tamat ? [kelereng] : []), { text: 'Lihat dulu' }]);
  }
  private fish() {
    if (this.penuh('ikan')) return;
    sfx.splash();
    this.hud.timing('Tunggu ikannya lewat, lalu tangkap', 1.35, 0.2, (ok) => {
      if (!ok) { sfx.splash(); return this.hud.toast('Yah, lepas. Coba lagi!'); }
      // titik air terdekat ke arah tengah kali
      const p = this.player.pos, arah = Math.sign(riverX(p.z) - p.x) || 1; let x = p.x + arah * 0.4; while (Math.abs(x - p.x) < 3 && terrainHeight(x, p.z) > RIVER_WATER - 0.12) x += arah * 0.1;
      this.tangkap('ikan', new THREE.Vector3(x, RIVER_WATER - 0.04, p.z), 0.55, () => { this.s.ikan += ukuranIkan(0.55); this.hud.toast('Dapat ikan!'); });
    });
  }
  private goal() {
    if (this.ball.olehAnak && !this.giat) return this.bolaWarga.gol();
    if (this.giat && !this.giat.k.gol) return; // bolanya tersenggol selagi mengejar atau mencari
    const g = this.giat?.k.gol?.(); if (g === 'lawan') sfx.fail(); else sfx.win(); if (g === undefined) this.hud.toast('GOOOL!'); if (!this.giat && this.adaTeman(25)) this.senangkan('gol');
  }
  // ---------- hari dan malam ----------
  private get diRumah() { const p = this.player.pos; return this.ruang.aktif === 'rumah' || Math.hypot(p.x - PLACES.rumah.x, p.z - PLACES.rumah.z) < 14; }
  private pamit() {
    const s = this.s, h = this.hud, O = ORANG_RUMAH; if (this.saatnyaBuku) return h.fade('', () => this.makanDiDalam(), 0.5);
    if (s.hour < JAM.pamit || s.hour >= JAM.khawatir || berizin(s)) return h.say([[O, kataAcak(s, berizin(s) && s.hour >= JAM.pamit ? 'mbahIzin' : s.hour >= JAM.khawatir ? 'mbahMalam' : s.hour < 10 ? 'mbahPagi' : 'mbahSiang')]]);
    h.ask(O, kataAcak(s, 'mbahPamit'), [{ text: 'Pamit main sampai malam', run: () => { s.izin = true; h.say([['Farel', 'Mbah, aku main dulu, ya! Pulangnya agak malam.'], [O, 'Izin boleh. Tapi jangan lewat jam sembilan, ya.']]); } }, { text: 'Iya, sebentar lagi' }]);
  }
  private alami(k: Kejadian) {
    const h = this.hud, O = ORANG_RUMAH;
    if (k === 'dipanggil') {
      h.gumam(O, 'Rel! Pulang, udah mau magrib!', 5); const t = this.terdekat(), kata = { Rangga: 'Udah magrib, takut dicari Mbah?', Rizky: 'Udah magrib. Aku pulang dulu, ya.', Nabila: 'Aku pulang. Kamu juga harusnya pulang.' }[t ?? ''];
      if (kata) this.nanti.push({ t: 5.5, fn: () => h.gumam(t, kata, 4) });
    } else if (k === 'khawatir') h.toast('Udah malam. Lampu depan rumah masih nyala, nungguin kamu.', 5);
    else if (k === 'dicari') this.mulaiCari();
    else if (k === 'tertidur') this.sleep('Udah larut. Matamu nggak kuat lagi.');
    else { const pulang = () => this.sleep('Mas Yanto tidak bertanya apa-apa di jalan.', DENDA); this.ruang.aktif ? h.say([['Mas Yanto', 'Ayo naik. Udah jam sebelas, Rel. Mbahmu belum tidur.']], pulang) : this.malam('dijemput', pulang); }
  }
  /** Mbah keluar mencari sambil membawa senter, mulai dari jalan yang tidak terlalu jauh. */
  private mulaiCari() {
    const p = this.player.pos, n = this.tokoh.Mbah, calon: P2[] = [];
    if (this.ruang.aktif) return this.hud.toast('Dari luar terdengar Mbah memanggil namamu.', 5);
    for (const j of [DESA, MELATI]) { const s = dekatDi(j, p.x, p.z).s; for (const k of [-34, -28, -20, 0, 20, 28, 34]) if (s + k > 4 && s + k < j.panjang - 4) calon.push(padaJalan(j, s + k, 0)); }
    if (p.x > 84) for (const k of [-28, 28]) calon.push({ x: Math.max(86, Math.min(330, p.x + k)), z: 0 }); // di seberang kali dan di pasar
    const jarak = (q: P2) => Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - 30), q = calon.sort((a, b) => jarak(a) - jarak(b))[0] ?? PLACES.rumah;
    Object.assign(n, { x: q.x, z: q.z, pergi: false, patuh: true, duduk: undefined, bicara: undefined, laju: 1.9 }); this.cari = { t: 0, panggil: 0.5, ujung: null, rute: [], lagi: 0, jauh: Math.max(48, Math.hypot(q.x - p.x, q.z - p.z) + 18) }; this.hud.toast('Ada cahaya senter di jalan.', 4);
  }
  private jalanCari(dt: number, free: boolean) {
    const c = this.cari!, s = this.s, h = this.hud, p = this.player, n = this.tokoh.Mbah, d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z);
    const beres = () => { this.cari = null; n.patuh = false; n.ke = undefined; n.laju = undefined; this.aturTokoh(this.hud.busyFade); };
    this.senter.update(true, n.x, n.z, n.c.root.rotation.y, this.t, d < 1.7); if (!free) return;
    if (this.diRumah) return beres();
    c.t += dt; // memutari bangunan; rutenya dihitung lagi kalau Farel pindah
    if (!c.ujung || (Math.hypot(c.ujung.x - p.pos.x, c.ujung.z - p.pos.z) > 2.5 && c.t > c.lagi)) { c.ujung = { x: p.pos.x, z: p.pos.z }; c.lagi = c.t + 1; c.rute = memutari(n, c.ujung, (q) => walkHeight(q.x, q.z) < -0.6 || tepi(q) || resolveCircle({ ...q }, 0.3)); }
    while (c.rute.length > 1 && Math.hypot(c.rute[0].x - n.x, c.rute[0].z - n.z) < 0.35) c.rute.shift();
    n.ke = d > 2.4 ? (c.rute.length > 1 ? c.rute[0] : { x: p.pos.x, z: p.pos.z }) : undefined;
    if ((c.panggil -= dt) < 0) { c.panggil = 11; h.gumam(ORANG_RUMAH, 'Farel! Le! Kamu di mana?', 4); }
    if (d < 3) {
      n.ke = undefined; sekaliSehari(s, 'disambut', 0);
      return this.malam('senter', () => h.fade('Pulang bareng, mengikuti cahaya senter.', () => { beres(); p.teleport(PLACES.rumah.x, PLACES.rumah.z); p.yaw = Math.PI; }, 2.6));
    }
    if (c.t > 75 || d > c.jauh) { sembunyi(s); beres(); h.toast('Cahaya senternya menjauh. Suara Mbah masih memanggil, makin pelan.', 5); }
  }
  /** Kejadian malam di tempat Farel sekarang. Sesudahnya Mbah berjalan kembali ke tempatnya. */
  malam(nama: 'senter' | 'telat' | 'toplesAmbil' | 'toplesBayar' | 'dijemput', usai: () => void) {
    const p = this.player, f = { x: p.pos.x, z: p.pos.z }, n = this.tokoh.Mbah, lagi = this.s.terlambat > 1; this.mainan.berhenti(); this.sapaan.tutup();
    if (nama === 'dijemput') {
      const j = jalanJemput(f), y = this.tokoh['Mas Yanto'], g = this.mangkal.g, mesin = new Loop('motor', { ref: 5 }); let t = 0; this.ojek?.batal(); this.batalJalan(y); this.taruh(y, { ...j.dari, yaw: j.yaw, motor: true });
      // meluncur masuk sambil mengerem, kakinya sudah turun
      this.titipan.push({ update: (dt) => { t += dt; const e = 1 - (1 - Math.min(1, t / 2.6)) ** 2, x = j.dari.x + (j.ke.x - j.dari.x) * e, z = j.dari.z + (j.ke.z - j.dari.z) * e; g.position.set(x, walkHeight(x, z), z); mesin.atur(0.5 - 0.25 * e, 1.1 - 0.4 * e, g.position); return this.sutradara.aktif || t < 0.5; }, buang: () => mesin.henti() });
      return this.sutradara.mulai(dijemput(f, j), usai);
    }
    this.batalJalan(n); Object.assign(n, { duduk: undefined, bicara: undefined, ke: undefined, pose: 'diam' }); const m = { x: n.x, z: n.z };
    this.sutradara.mulai(nama === 'senter' ? ketemuSenter(f, m, lagi) : nama === 'telat' ? pulangTelat(f, m, lagi) : tanyaToples(f, m, nama === 'toplesBayar'), () => { usai(); if (!this.cari) this.aturTokoh(); });
  }
  /** Yang dikatakan Mbah saat Farel sampai rumah sore atau malam hari. Sekali untuk tiap kejadian. */
  private sambut() {
    const s = this.s, n = this.tokoh.Mbah; if (sarapanPertama(s) && !this.ruang.aktif && !n.pergi && !n.jalan && !this.sapaan.aktif && Math.hypot(n.x - this.player.pos.x, n.z - this.player.pos.z) < 5 && sekaliSehari(s, 'tagihSarapan', 0)) return this.sapaan.mulai({ Mbah: n }, [{ siapa: 'Mbah', teks: 'Sarapan dulu, Le. Perut kosong itu gampang marah.', mood: 'senang' }, { siapa: 'Farel', klip: 'angguk' }, { siapa: 'Mbah', teks: 'Ayo masuk, Mbah temenin makan.', mood: 'senang' }]);
    if (s.hour < WARUNG_LEWAT || n.pergi || this.ruang.aktif || Math.hypot(n.x - this.player.pos.x, n.z - this.player.pos.z) > 5) return;
    if (s.hariIni.includes('pulangTelat') && sekaliSehari(s, 'disambut', 0)) return this.malam('telat', () => {});
    const m = hasilMarkas(s);
    if (m && m !== 'tolak' && 'markas' in s.tamat && !s.pilih['markas.malam']) {
      s.pilih['markas.malam'] = 'ya';
      return this.malam(m === 'ambil' ? 'toplesAmbil' : 'toplesBayar', () => {});
    }
    if (saatnyaSenter(s, letakTokoh(s, 'Mbah')) && !n.jalan && !this.player.riding && !this.sapaan.aktif) return this.putar('kasihSenter', () => { terimaSenter(s); this.simpanOtomatis(); });
    if (s.hour >= JAM.dipanggil && s.hour < JAM.khawatir && !berizin(s) && sekaliSehari(s, 'disambutSore', 0)) this.sapaan.mulai({ Mbah: n }, [{ siapa: 'Mbah', teks: 'Nah, gitu. Sana mandi, terus makan.', mood: 'senang' }, { siapa: 'Farel', klip: 'angguk', mood: 'senang' }]);
  }
  /** Untuk dev/lompat.ts. */
  tidurDev() { sekaliSehari(this.s, TANDA_AGEN, 0); this.sleep('Lompat ke besok...', 0, 'singkat'); }
  /** Untuk dev/lompat.ts: boleh pindah misi, juga di tengah cutscene atau permainan. */
  get bolehLompat() { return this.hud.started && !this.hud.busyFade && !this.celaka && !this.cari && !this.dijeda && !this.cermin; }
  /** Untuk dev/lompat.ts: ganti ceritanya dengan `s`, lalu mulai di dekat `di`. `kamar` = bangun tidur di rumah. */
  keMisi(judul: string, s: GameState, di: P2 | null, kamar = false) {
    const p = this.player; this.hud.fade(judul, () => {
      this.sutradara.batal(); this.batalKetuk(); this.pelarian.batal(); this.tungguKabar = 0; this.lepasPandu(); if (this.giat) this.tutupGiat(); this.nanti = []; this.mainan.berhenti(); if (p.riding) p.toggleBike(); p.kembalikan(true);
      Object.assign(this.s, s); this.honor.lupakan(); this.rasa.lupakan(); this.jamLalu = s.hour; this.suara.lupakanJam();
      if (kamar) { this.ruang.masuk('rumah'); p.teleport(KASUR.x, KASUR.z); p.yaw = Math.PI / 2; this.input.yaw = 0.6; }
      else {
        if (this.ruang.aktif) this.ruang.keluar(); const q = di ?? PLACES.rumah, maju = di && 'yaw' in di ? (di as Tempat).yaw : 0; let t: P2 = q;
        // di depan tujuannya, di tanah yang lapang
        cari: for (const r of [2.1, 1.7, 2.8, 3.6, 4.5]) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
          const u = { x: q.x + Math.sin(maju + a) * r, z: q.z + Math.cos(maju + a) * r }, g = { ...u }; if (!resolveCircle(g, 0.4) && !tepi(u)) { t = u; break cari; }
        }
        p.teleport(t.x, t.z); p.yaw = Math.atan2(q.x - t.x, q.z - t.z); this.input.yaw = p.yaw + Math.PI;
        if (sepedaFarelAda(this.s)) for (const a of [1.6, -1.6, 2.4, -2.4, 3.1]) { const u = { x: t.x + Math.sin(p.yaw + a) * 1.4, z: t.z + Math.cos(p.yaw + a) * 1.4 }; if (!resolveCircle({ ...u }, 0.6) && !tepi(u)) { p.aturMilik(true); p.parkBike(u.x, u.z, p.yaw, p.milik); break; } } // sepedanya ikut dibawa
      }
      this.aturTokoh(true); this.wargaLangsung(); this.jajan.atur(true); this.periksa(); if (kini(this.s, 'tiba')?.isi.adegan === 'bangunPagi') this.ceritaJalan(); else if (kamar) this.pamitMbah(); // selagi layarnya masih gelap
    }, 0.8);
  }
  /** Duduk di bangku teras rumah Mbah sambil membawa bukunya: siangnya boleh dilewati. */
  private get bisaTungguMbah() { const { x, z } = this.player.pos, q = DENAH_MBAH.bangku; return sedang(this.s, 'utangBuTejo', 'tungguMalam') && this.s.hour < 18 && !this.ruang.aktif && !this.hud.busyFade && Math.hypot(q.x - x, q.z - z) < 1.6; }
  private tungguMbah() {
    const s = this.s; this.hud.prompt(null); this.hud.fade('Menunggu Mbah pulang...', () => { lapar(s, 18 - s.hour); s.hour = 18; this.jamLalu = 18; this.suara.lupakanJam(); this.aturTokoh(true); this.wargaLangsung(); this.jajan.atur(true); this.aturLapak(true); this.periksa(); if (this.saatnyaBuku) setTimeout(() => this.makanDiDalam(), 1500); /* layarnya masih gelap: langsung disambung makan malamnya */ }, 2);
  }
  /** Mbah sudah pulang dan bukunya tinggal diserahkan sambil makan malam. */
  private get saatnyaBuku() { const s = this.s; return sedang(s, 'utangBuTejo', 'bukuDitutup') && s.hour >= 18 && waktuMakan(s) === 'malam' && !this.pandu && !this.cari; }
  private makanDiDalam() { if (!this.saatnyaBuku) return; if (this.player.riding) this.player.toggleBike(); this.mainan.berhenti(); this.ruang.masuk('rumah'); this.player.teleport(DEKAT_MEJA.x, DEKAT_MEJA.z); this.duduk('malam', true); }
  /** Tidur di kasur. Kadang Mbah menyelimuti dulu. */
  private tidur() {
    const s = this.s, zzz = () => { this.hud.tahan = true; this.larut.tahan(() => { this.hud.tahan = false; this.sutradara.mulai(TIDUR, () => {}); this.larut.lepas(0.45); }); }; if (!diselimuti(s.hour, s.day) || letakTokoh(s, 'Mbah') !== SEHARI_HARI.Mbah(s)) return zzz();
    this.malamMbah.lepas(); this.sutradara.mulai(MENYELIMUTI, () => {}); /* layarnya menggelap sebelum adegannya habis, lewat acara `pulas` */ diDalam(this.tokoh.Mbah.c.root, true);
  }
  /** Malam hari 4: sebelum pagi, Farel terbangun dan mendengar Mbah bicara dengan agen warung (lakonAgen.ts). Tidurnya diteruskan lewat acara `pulas`. */
  private tidurAgen: (() => void) | null = null;
  private dengarAgen(text: string, fine: number) {
    const s = this.s, jam = s.hour, m = this.tokoh.Mbah;
    this.hud.fade(text, () => {
      this.malamMbah.lepas(); this.sapaan.tutup(); this.mainan.berhenti(); this.lepasPandu(); if (this.giat) this.tutupGiat(); if (this.cari) { this.cari = null; Object.assign(m, { patuh: false, laju: undefined }); } if (this.player.riding) this.player.toggleBike();
      s.hour = this.jamLalu = JAM_AGEN; this.suara.lupakanJam(); this.batalJalan(m); Object.assign(m, { pergi: false, ke: undefined, rantau: undefined, tempel: undefined, bicara: undefined, pose: 'diam' }); this.taruh(m, LETAK.teras);
      this.tidurAgen = () => { this.tidurAgen = null; sekaliSehari(s, TANDA_AGEN, 0); s.hour = this.jamLalu = jam; const tidur = () => { if (this.hud.busyFade) setTimeout(tidur, 50); else this.sleep('', fine, 'kasur'); }; tidur(); }; /* dilewati selagi layarnya masih gelap: tunggu dulu */ this.sutradara.mulai(LAKON.malamAgen, () => this.tidurAgen?.());
    }, 1.3);
  }
  /** `cara`: 'kasur' = dari kasur, langsung ke malam yang lewat cepat; 'luar' = layar gelap berisi `text` dulu; 'singkat' = tanpa adegan. */
  private sleep(text: string, fine = 0, cara: 'kasur' | 'luar' | 'singkat' = 'luar') {
    if (malamAgen(this.s)) return this.dengarAgen(text || 'Zzz...', fine);
    this.temuan.titipIkan('Ikannya disimpan Mbah. Digoreng buat makan malam besok.'); const s = this.s, hari = s.day, jam = s.hour, kata = belumBeres(s).length ? '' : kalimatMalam(s); let pagi = () => {};
    const ganti = () => { if (this.sutradara.aktif) this.sutradara.batal();
      s.money = Math.max(0, s.money - fine); const { maju, kabar } = akhiriHari(s); this.jamLalu = s.hour; this.suara.lupakanJam();
      this.malamMbah.lepas(); Kamar.rapikan(); if (this.kamar) { this.kamar.tutup(); this.kamar = null; diDalam(this.tokoh.Mbah.c.root, false); }
      this.pelarian.batal(); this.tungguKabar = 0; this.pegangan.masukkan(); this.sentuh.bawa('kosong'); this.batalKetuk(); this.lepasPandu(); if (this.giat) this.tutupGiat(); if (this.cari) { this.cari = null; Object.assign(this.tokoh.Mbah, { patuh: false, ke: undefined, laju: undefined }); } this.nanti = [];
      const penuh = maju ? (hasilMarkas(s) === 'tolak' && 'markas' in s.tamat ? 1000 : 500) : 0, potong = potongSaku(s, penuh), saku = penuh - potong; s.money += saku;
      if (this.player.riding) this.player.toggleBike(); this.player.kembalikan(true); // becak dan motor diambil lagi pemiliknya
      this.ruang.masuk('rumah'); this.player.teleport(KASUR.x, KASUR.z); this.player.yaw = Math.PI / 2; this.input.yaw = 0.6; this.aturTokoh(true); this.wargaLangsung();
      const beri = () => { this.hud.toast(fine ? `Ongkos ojek ${rupiah(fine)} dipotong dari uang jajan` : potong ? `Uang jajan ${rupiah(penuh)}, dipotong ${rupiah(potong)} buat uang Pak RT.` : saku > 500 ? `Uang jajan ${rupiah(saku)}. "Buat cucu Mbah yang jujur."` : maju ? `Selamat pagi! Uang jajan ${rupiah(saku)}` : 'Selamat pagi! Urusan kemarin belum selesai.', 3.8); this.periksa(...kabar); if (maju && s.day === 2 && setelan.hud === 'bertahap') this.nanti.push({ t: 6, fn: () => this.hud.toast(`Layarnya sekarang lebih bersih. ${layar.sentuh ? 'Ketuk tombol mainan' : `Ketuk ${tulisanTombol('mainan')}`} untuk melihat semuanya.`, 6) }); };
      pagi = () => { if (maju) this.hud.hariBaru(s.day); if (kini(s, 'tiba')?.isi.adegan === 'bangunPagi') { this.nanti.push({ t: 0.4, fn: beri }); this.ceritaJalan(); } else if (this.pamitMbah()) this.nanti.push({ t: 0.4, fn: beri }); else if (cara === 'singkat') beri(); else this.sutradara.mulai(BANGUN, beri); };
    };
    if (cara === 'singkat' || !this.potret) return this.hud.fade(text + (kata ? `\n\nBuku Tulis, hari ${hari}\n"${kata}"` : ''), () => { ganti(); pagi(); }, text && kata ? 5 : 1.3);
    const malam = () => { ganti(); const orang = this.npcs.filter((n) => n.c.root.visible); for (const n of orang) n.c.root.visible = false; /* mereka sudah di tempat paginya, jadi belum boleh terlihat selagi malam */ this.orangMalam = orang; this.ruang.keluar(); this.hud.lakon(true); this.malamLewat = (this.malamCepat ??= new MalamCepat(this.camera, () => this.larut.tahan(() => { this.malamCepat!.tutup(); this.malamLewat = null; for (const n of this.orangMalam) n.c.root.visible = true; this.orangMalam = []; this.hud.lakon(false); this.ruang.masuk('rumah'); pagi(); this.larut.lepas(0.9); }))); this.malamLewat.mulai(jam, hari, kata); };
    if (cara === 'kasur') { this.hud.tahan = true; this.larut.tahan(() => { this.hud.tahan = false; malam(); this.larut.lepas(1.1); }); } else this.hud.fade(text, malam, 1.3);
  }
  private malamCepat?: MalamCepat; private malamLewat: MalamCepat | null = null; private orangMalam: Npc[] = [];
  /** Jam untuk langit dan cahayanya. */ get jamLangit() { return this.malamLewat?.jam ?? this.s.hour; }
  /** Malam yang lewat cepat: hanya langit, lampu rumah, dan bunyinya yang berjalan. */
  private langkahMalam(dt: number, m: MalamCepat) {
    const { s, input, player: p } = this; if (input.hit('interaksi') || input.hit('lompat')) m.lewati(); m.update(dt); this.sky.update(m.jam, this.camera.position, m.jam > 12 ? s.day - 1 : s.day); this.rumahHidup.update(dt, this.sky.malam, this.camera.position); this.world.update(dt, this.camera.position); this.suara.lupakanJam(); this.suara.update(dt, m.jam, p, input.yaw, false, s.day); input.endFrame();
  }
  /** Pagi yang Mbah berangkat duluan: pamit di pintu, keluar, lalu berjalan ke warung. */
  private pamitMbah(): boolean {
    const s = this.s, id = kabarPagi(s), k = id ? MISI[id].kabar! : null, n = this.tokoh.Mbah; if (k?.saat !== 'bangun' || letakTokoh(s, 'Mbah') !== LETAK.warung) return false;
    this.tahuKabar(id!); this.malamMbah.lepas(); this.sutradara.mulai(pamitPagi(k.kata!), () => { diDalam(n.c.root, false); Object.assign(n, { ...KELUAR_PINTU, pergi: false }); this.kirim(n, LETAK.warung, KELUAR_PINTU); n.jalan!.pamit = true; }); diDalam(n.c.root, true); return true;
  }
  /** Antar tokoh ke tempatnya sekarang: mereka berjalan sendiri. `langsung` = semua sudah di tempatnya (saat dimuat, bangun tidur, atau layar gelap); 'adegan' = hanya yang tempatnya di dekat Farel. */
  private aturTokoh(langsung: boolean | 'adegan' = false) {
    if (langsung === true) this.rumahHidup?.rapat();
    for (const t of TOKOH) {
      if (t === 'Mas Yanto' && this.ojek?.pergi) { if (langsung !== true && !this.ruang.aktif && !this.cari && letakTokoh(this.s, t) === SEHARI_HARI[t](this.s)) continue; this.ojek.batal(); } // sedang mengantar penumpang
      if ((t === 'Mas Yanto' && this.pelarian?.aktif) || (t === 'Mbah' && this.cari) || this.sutradara.punya(t) || this.pandu?.p.siapa === t || this.tokoh[t].dipegang || this.pelempar.punya(this.tokoh[t])) { this.batalJalan(this.tokoh[t]); continue; }
      const n = this.tokoh[t], q = letakTokoh(this.s, t), pulang = !q && !SEHARI_HARI[t](this.s), gelap = this.ruang.aktif || this.hud.busyFade, f = this.player.pos;
      const segera = langsung === true || (langsung === 'adegan' && (q ? Math.hypot(q.x - f.x, q.z - f.z) < 35 : !pulang));
      if (n.pintu && !segera && !gelap) continue; // selesaikan dulu melewati pintunya
      if (n.jalan && !segera && (n.jalan.pamit || !(gelap && !this.terlihat(n))) && n.jalan.ke === q) continue;
      this.batalJalan(n);
      if (q ? !n.pergi && (n.rantau ?? n).x === q.x && (n.rantau ?? n).z === q.z : n.pergi) continue;
      if (!segera && n.ke && q && Math.hypot(n.ke.x - q.x, n.ke.z - q.z) < 0.1) continue; // sedang kembali ke tempatnya sesudah adegan
      if (!segera && !gelap) {
        const rumah = RUMAH[t];
        if (n.pergi) { // keluar dari rumahnya dulu, asal tidak muncul di depan mata
          const keluar = rumah && q === SEHARI_HARI[t](this.s); if (keluar) { this.rumahHidup.buka(NOMOR[t]!); n.pintu = { no: NOMOR[t]!, t: 0, tuju: q, ke: depan(NOMOR[t]!) }; continue; }
          if (this.terlihat(q!)) continue;
        } else if (t !== 'Mas Yanto' && (q || (pulang && rumah))) { this.berangkat(t, n, q); continue; }
        else if (this.terlihat(n) || (q && this.terlihat(q))) continue;
      }
      n.ke = undefined; this.taruh(n, q); if (q) n.c.root.rotation.y = q.yaw;
    }
  }
  /** Tokoh cerita sedang bebas mengerjakan kesehariannya. */
  private leluasa(t: Tokoh) {
    const n = this.tokoh[t]; if (n.pergi || n.c.sedangJatuh || (t === 'Mas Yanto' && this.ojek?.pergi) || n.jalan || n.pintu || n.dipegang || n.patuh || this.cari || this.ruang.aktif || this.hud.busyFade || this.sutradara.aktif || this.sapaan.punya(n) || this.pandu?.p.siapa === t || this.pelempar.punya(n) || (this.giat && !this.giat.k.bebas)) return false;
    return letakTokoh(this.s, t) === SEHARI_HARI[t](this.s);
  }
  private berangkat(t: Tokoh, n: Npc, ke: Tempat | null) {
    // pergi dari dekat Farel: pamit dulu, supaya tidak terasa menghilang
    if (t === 'Rangga' && ke === LETAK.markas.Rangga && Math.hypot(n.x - this.player.pos.x, n.z - this.player.pos.z) < 22 && !this.hud.blocking && !this.hud.busyFade && !this.sutradara.aktif && sekaliSehari(this.s, 'pamitMarkas', 0)) this.hud.gumam('Rangga', 'Aku ke markas dulu, ya!', 3.5);
    this.kirim(n, ke, RUMAH[t]!, LAJU[t]);
  }
  private kirim(n: Npc, ke: Tempat | null, rumah: P2, laju = 1.6) {
    const tuju = ke ?? rumah; Object.assign(n, { rantau: undefined, ke: undefined, duduk: undefined, bicara: undefined, pose: 'diam', tempel: undefined }); n.c.dudukan = null;
    if (!this.ruang.aktif && !diWarung(n)) resolveCircle(n, 0.24); /* bangku teras di depan pintunya */ n.geser = undefined; n.jalan = { rute: rutePindah(n, tuju, (p) => resolveCircle(p, 0.3)), s: 0, ke, tunggu: 0, laju }; n.laju = n.jalan.laju;
  }
  /** Selama Farel di dalam rumah dunia luarnya berhenti, kecuali Mbah yang baru pamit: ia terus berjalan. */
  private jalanTerus(dt: number) {
    const n = this.tokoh.Mbah, j = n.jalan; if (!j?.pamit || !j.ke) return; const akhir = j.rute.length - 1, i = Math.min(akhir - 1, Math.floor(j.s)), a = j.rute[i], b = j.rute[i + 1];
    j.s += (j.laju * dt) / Math.max(0.2, Math.hypot(b.x - a.x, b.z - a.z)); if (j.s >= akhir) { const q = j.ke; this.batalJalan(n); return this.taruh(n, q); }
    const q = titikRute(j.rute, j.s); n.yaw = Math.atan2(b.x - a.x, b.z - a.z); n.x = q.x; n.z = q.z; n.geser = undefined; n.c.root.position.set(q.x, walkHeight(q.x, q.z), q.z); n.c.root.rotation.y = n.yaw;
  }
  /** Titik yang dilewati supaya masuk lewat bukaannya, bukan menembus pagar atau meja. Kosong = garis lurusnya sudah bebas. */
  private celah(n: P2, ke: P2): P2[] { const w = bukaanWarung(n, ke); if (w) { const dalam = diWarung(n), luar = dalam ? w[1] : w[0], q = Math.hypot(ke.x - n.x, ke.z - n.z) > 30 ? null : dalam ? lewatBukaan(luar, ke, padatOrang) : lewatBukaan(n, luar, padatOrang); return dalam ? [...w, ...(q ?? [ke])] : [...(q?.slice(0, -1) ?? []), ...w, ke]; } if (diWarung(n)) return []; if (Math.hypot(ke.x - n.x, ke.z - n.z) > 30) return []; const r = lewatBukaan(n, ke, padatOrang); return r && r.length > 1 ? r : []; }
  private batalJalan(n: Npc) { if (n.pintu) { if (n.ke === n.pintu.ke) n.ke = n.laju = undefined; n.pintu = undefined; } if (n.jalan) { n.jalan = undefined; n.laju = undefined; n.geser = undefined; } }
  /** Nomor rumah yang ambang pintunya paling jauh `r` dari `p`, atau -1. */
  private pintuDi(p: P2, r: number) { return AMBANG.findIndex((a) => Math.abs(a.x - p.x) < r && Math.abs(a.z - p.z) < r); }
  private bukaanRumah(n: Npc) { const i = this.pintuDi(n, 0.45); return this.rumahHidup.bergerak.includes(i) ? i : -1; }
  /** Di jalur daun pintu rumah ke-`i`. */
  private diPintu(i: number, p: P2) { const h = HOUSES[i], q = keTapak(h, p.x, p.z); return Math.abs(q.u - sumbuPintu(i)) < 0.7 && q.v > 0.9 && q.v < 2.45; }
  /** Farel ada di jalur pintunya, atau ada orang lain yang sedang melewatinya. */
  private pintuDipakai(i: number, n?: Npc) { return this.diPintu(i, this.player.pos) || this.npcs.some((o) => o.bukaan?.i === i || (o !== n && !o.pergi && !!o.ke && this.diPintu(i, o))); }
  private siapPintu(i: number) { this.rumahHidup.buka(i); return this.rumahHidup.terbuka(i) && !this.pintuDipakai(i); }
  /** Daun pintu tidak menutup selama ada orang di jalurnya, dan berhenti kalau itu Farel. */
  private jagaPintu() {
    const { bergerak, halang } = this.rumahHidup; halang.clear();
    for (const i of bergerak) if (!this.sutradara.aktif && this.diPintu(i, this.player.pos)) halang.set(i, true); else if (this.npcs.some((o) => o.bukaan?.i === i || (!o.pergi && this.diPintu(i, o)))) halang.set(i, false);
  }
  /** Mau masuk, tetapi pintunya belum terbuka atau sedang dilewati orang: menunggu di depannya. */
  private antrePintu(n: Npc) {
    const i = this.sutradara.aktif ? -1 : this.pintuDi(n.ke!, 0.05); if (i < 0) return false; const l = Math.hypot(n.x - n.ke!.x, n.z - n.ke!.z), p = this.player.pos; if (l > 3.2) return false; this.rumahHidup.buka(i);
    return this.diPintu(i, n) ? this.diPintu(i, p) && Math.hypot(p.x - n.x, p.z - n.z) < 1 : l < 1.35 && (!this.rumahHidup.terbuka(i) || this.pintuDipakai(i, n));
  }
  /** Dari atau ke teras di sisi engsel: memutari ujung daun pintu yang terbuka. */
  private lewatDaun(n: P2, ke: P2): P2[] | null {
    const masuk = this.pintuDi(ke, 0.05), i = masuk >= 0 ? masuk : this.pintuDi(n, 0.3); if (i < 0) return null; const s = sumbuPintu(i), o = masuk >= 0 ? n : ke, q = keTapak(HOUSES[i], o.x, o.z);
    return q.u - s > 0.25 && q.u < 4 && q.v > 1 && q.v < 3.2 ? [diTapak(HOUSES[i], s - 0.3, 2.75), ke] : null;
  }
  /** Yang baru masuk rumah masih terlihat melangkah sampai ke balik dindingnya. */
  private hilangDiPintu(n: Npc, dt: number) {
    const r = n.c.root; if (n.luar) { n.luar = false; const i = r.visible && Math.hypot(r.position.x - n.x, r.position.z - n.z) < 0.5 ? this.bukaanRumah(n) : -1; n.bukaan = i < 0 ? undefined : { i, t: 0, keluar: false }; } const q = n.bukaan; if (!q || q.keluar) { n.bukaan = undefined; r.visible = false; r.scale.z = r.scale.x; return; }
    if (!this.rumahHidup.terbuka(q.i)) { this.rumahHidup.buka(q.i); return n.c.update(dt, 'diam', 0); }
    const a = dalamPintu(q.i), k = ((q.t += dt) * LAJU_PINTU) / Math.max(0.1, Math.hypot(a.x - n.x, a.z - n.z)); if (k > 1) { n.bukaan = undefined; r.visible = false; r.scale.z = r.scale.x; return; }
    r.position.x = n.x + (a.x - n.x) * k; r.position.z = n.z + (a.z - n.z) * k; r.rotation.y += wrap(HOUSES[q.i].rot + Math.PI - r.rotation.y) * Math.min(1, dt * 9); this.tipis(n, (1 - k) * Math.hypot(a.x - n.x, a.z - n.z)); n.c.update(dt, 'jalan', LAJU_PINTU);
  }
  /** Selama menembus bidang gambar ruangannya badannya menipis ke arah jalannya, supaya kepala dan badannya lewat bersamaan. `l` = jaraknya dari titik di dalam. */
  private tipis(n: Npc, l: number) { const k = Math.max(0, Math.min(1, (l - 0.42) / 0.4)), r = n.c.root; r.scale.z = r.scale.x * (0.35 + 0.65 * k * k * (3 - 2 * k)); }
  /** Keluar masuk lewat pintu rumahnya: pintunya terbuka dulu, lalu ia melangkah melewati ambangnya. */
  private lewatPintu(n: Npc, dt: number) {
    const q = n.pintu!; if (n.c.sedangJatuh || this.sapaan.punya(n)) return; q.t += dt; const sampai = !n.ke || Math.hypot(n.x - q.ke.x, n.z - q.ke.z) < 0.25;
    if (n.pergi) { if (q.t < 0.7 || !this.siapPintu(q.no)) return; const a = ambang(q.no); Object.assign(n, { x: a.x, z: a.z, yaw: HOUSES[q.no].rot, pergi: false, geser: undefined, ke: q.ke, laju: LAJU_PINTU }); n.c.root.rotation.set(0, n.yaw, 0); n.c.root.position.set(a.x, walkHeight(a.x, a.z), a.z); return; }
    if (!q.tuju) { if (Math.hypot(n.x - q.ke.x, n.z - q.ke.z) > 0.25 && (q.t < 7 || this.terlihat(n))) { n.ke ??= q.ke; n.laju = LAJU_PINTU; return; } this.batalJalan(n); n.pergi = true; return; }
    if (sampai || q.t > 9) { const t = this.namaNpc(n) as Tokoh; this.batalJalan(n); this.berangkat(t, n, q.tuju); }
  }
  /** Satu langkah di rutenya. Mengembalikan false selama ia berhenti. */
  private melangkah(n: Npc, dt: number, d: number): boolean {
    const j = n.jalan!, akhir = j.rute.length - 1, p = this.player.pos, maju = titikRute(j.rute, Math.min(akhir, j.s + 1.2));
    if (j.s >= akhir) { if (j.ke) { this.batalJalan(n); this.taruh(n, j.ke); } else { const no = NOMOR[this.namaNpc(n) as Tokoh]; this.batalJalan(n); if (no === undefined) n.pergi = true; else { this.rumahHidup.buka(no); n.pintu = { no, t: 0, tuju: null, ke: ambang(no) }; n.ke = n.pintu.ke; n.laju = LAJU_PINTU; } } return false; }
    const hx = maju.x - n.x, hz = maju.z - n.z, hl = Math.hypot(hx, hz) || 1, hadang = d < 1.2 && ((p.x - n.x) * hx + (p.z - n.z) * hz) / hl > 0.3;
    const sini = diJalanRaya(n).di; if (sini) this.traffic.pejalan.push({ x: n.x, z: n.z }); // kendaraan berhenti untuknya, juga selagi ia disapa di tengah jalan
    if (this.dihadang(n, hadang, d, dt) || n.c.sedangJatuh || this.sapaan.punya(n) || (this.hud.blocking && d < 5)) return false;
    // di tepi jalan raya ia menunggu sampai lengang dulu
    const muka = titikRute(j.rute, Math.min(akhir, j.s + TEPI));
    if (sini) j.tunggu = 0; else if (diJalanRaya(muka).di) { if (this.traffic.ditempati(muka) || (!this.traffic.lengang(muka, true) && (j.tunggu += dt) < SABAR)) return false; this.traffic.pejalan.push(muka); }
    // titik rutenya bisa sedikit bergeser karena menghindari benda, jadi langkahnya diukur dalam meter
    const i = Math.min(akhir - 1, Math.floor(j.s)), a = j.rute[i], b = j.rute[i + 1], l = Math.max(0.2, Math.hypot(b.x - a.x, b.z - a.z));
    const q = titikRute(j.rute, j.s), u = titikRute(j.rute, Math.max(0, j.s - 0.6)), v = titikRute(j.rute, Math.min(akhir, j.s + 0.6)), hv = Math.hypot(v.x - u.x, v.z - u.z) || 1, g = (n.geser ??= { o: 0, tunggu: 0, x: q.x, z: q.z, di: q, tuju: q });
    const k = this.sisih(n, g, q, (v.x - u.x) / hv, (v.z - u.z) / hv, dt, akhir - j.s); if (!k.henti) j.s = Math.min(akhir, j.s + (j.laju * dt) / l); return this.geserKe(n, k, dt);
  }
  /** Benda yang diputari orang yang berjalan. Disusun sekali tiap frame. */
  private halangan: Halangan[] = [];
  private susunHalangan() {
    const p = this.player, h: Halangan[] = (this.halangan = []), f = p.pos, dekat = (q: P2) => Math.abs(q.x - f.x) < 70 && Math.abs(q.z - f.z) < 70;
    for (const b of p.sepeda) if (!(p.riding && b === p.bike) && b.root.visible && dekat(b.root.position)) for (const [m, r] of b.fisik.badan) h.push({ x: b.root.position.x + Math.sin(b.root.rotation.y) * m, z: b.root.position.z + Math.cos(b.root.rotation.y) * m, r: Math.max(r, b.roboh ? 0.5 : 0.32) });
    if (this.mangkal.g.visible) for (const m of [-0.6, 0, 0.6]) h.push({ x: this.mangkal.g.position.x + Math.sin(this.mangkal.g.rotation.y) * m, z: this.mangkal.g.position.z + Math.cos(this.mangkal.g.rotation.y) * m, r: 0.4, siapa: this.tokoh['Mas Yanto'] });
    for (const q of [...this.chickens.letak, ...this.cats.letak]) if (dekat(q)) h.push({ x: q.x, z: q.z, r: 0.2 });
    for (const n of this.npcs) if (!n.pergi && !n.tempel && dekat(n)) h.push({ x: n.x, z: n.z, r: 0.28, siapa: n });
    if (!this.ball.dikuasai) h.push({ x: this.ball.pos.x, z: this.ball.pos.z, r: 0.16, siapa: this.ball });
  }
  /** Motor ojek itu padat, dan sepeda tidak bisa berhenti di dalamnya. Pemiliknya sendiri boleh. */
  private tahanMotor() {
    const g = this.mangkal.g, p = this.player; if (!g.visible || this.ruang.aktif || p.pos.y > g.position.y + 0.95 || (p.pos.x - g.position.x) ** 2 + (p.pos.z - g.position.z) ** 2 > 9) return;
    const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), badan = p.riding ? p.bike.fisik.badan : [[0, 0.22] as [number, number]];
    for (const [m, r] of badan) {
      const dx = p.pos.x + Math.sin(p.yaw) * m - g.position.x, dz = p.pos.z + Math.cos(p.yaw) * m - g.position.z, x = c * dx - s * dz, z = s * dx + c * dz, tz = Math.max(-0.82, Math.min(0.78, z)), d = Math.hypot(x, z - tz), masuk = r + 0.24 + (tz > 0.2 && tz < 0.6 ? 0.1 : 0) - d; if (masuk <= 0) continue;
      const nx = d > 1e-4 ? x / d : 1, nz = d > 1e-4 ? (z - tz) / d : 0, X = c * nx + s * nz, Z = -s * nx + c * nz, v = Math.min(0, p.vel.x * X + p.vel.z * Z); p.pos.x += X * masuk; p.pos.z += Z * masuk; p.vel.x -= v * X; p.vel.z -= v * Z;
    }
  }
  /** Letak badan `n` di samping titik `p` di jalurnya, supaya tidak menembus benda di depannya. */
  private sisih(n: Npc, g: Geser, p: P2, hx: number, hz: number, dt: number, sisa: number) {
    const f = this.player, main = n.dipegang || this.bolaWarga.punya(n) || (!!this.pandu?.p.bola && this.tokoh[this.pandu.p.siapa] === n), /* yang sedang bermain atau menggiring justru mendekati bolanya */ h = this.halangan.filter((q) => q.siapa !== n && !(main && q.siapa === this.ball) && Math.abs(q.x - p.x) < 5 && Math.abs(q.z - p.z) < 5), raya = diJalanRaya(p).di;
    if ((n.hadang ?? 0) >= SABAR_HADANG) h.push({ x: f.pos.x, z: f.pos.z, r: f.riding ? 0.7 : 0.35 });
    return menyisih(g, p, hx, hz, h, (q) => !basah(q) && walkHeight(q.x, q.z) > -0.4 && (raya || !diJalanRaya(q).di) && !resolveCircle({ x: q.x, z: q.z }, 0.2), dt, sisa);
  }
  /** Pindah ke `k`, menghadap arah geraknya. Mengembalikan apakah kakinya melangkah. */
  private geserKe(n: Npc, k: P2, dt: number) { const x = k.x - n.x, z = k.z - n.z, l = Math.hypot(x, z); n.x = k.x; n.z = k.z; if (l < 0.25 * dt) return false; n.yaw = Math.atan2(x, z); return true; }
  /** Farel di depannya: ditunggu sebentar, siapa tahu mau mengobrol, lalu diputari. */
  private dihadang(n: Npc, ya: boolean, d: number, dt: number) { n.hadang = ya ? (n.hadang ?? 0) + dt : d > 2.6 ? 0 : n.hadang; return ya && n.hadang! < SABAR_HADANG; }
  /** Berjalan lurus ke `ke` sambil memutari benda. Mengembalikan apakah kakinya melangkah. */
  private melaju(n: Npc, ke: P2, v: number, dt: number, sisa?: number) {
    let g = n.geser; if (!g || Math.hypot(g.di.x - n.x, g.di.z - n.z) > 0.02 || Math.hypot(g.tuju.x - ke.x, g.tuju.z - ke.z) > 0.3) g = n.geser = { o: 0, tunggu: g?.tunggu ?? 0, x: n.x, z: n.z, di: n, tuju: ke };
    const ex = ke.x - g.x, ez = ke.z - g.z, l = Math.hypot(ex, ez); if (l < 0.12) { n.geser = undefined; return true; } const hx = ex / l, hz = ez / l, k = this.sisih(n, g, g, hx, hz, dt, sisa ?? l), s = k.henti ? 0 : Math.min(l, v * dt);
    g.x += hx * s; g.z += hz * s; g.tuju = { x: ke.x, z: ke.z }; g.di = { x: k.x + hx * s, z: k.z + hz * s }; return this.geserKe(n, g.di, dt);
  }
  private taruh(n: Npc, q: Tempat | null) {
      n.rantau = undefined; n.pergi = !q; n.luar = !!q; n.bukaan = undefined; if (q) { n.x = q.x; n.z = q.z; n.yaw = q.yaw; n.pose = q.masak ? 'masak' : 'diam'; n.bicara = q.bicara; n.duduk = q.duduk; if (q.motor) { this.mangkal.g.position.set(q.x, walkHeight(q.x, q.z), q.z); this.mangkal.g.rotation.y = q.yaw; } n.tempel = q.motor ? { g: this.mangkal.g, di: new THREE.Vector3(), yaw: 0, dudukan: this.mangkal.santai } : q.mancing ? this.pemancing.tempel() : undefined; n.c.dudukan = n.tempel?.dudukan ?? null; }
    if (q?.duduk && this.mainan.aktif) { // Farel sudah di bangku itu: duduk di sisi yang kosong
      const p = this.player.pos, { u, v } = keTapak({ x: q.x, z: q.z, rot: q.yaw }, p.x, p.z); if (Math.abs(u) < 0.75 && Math.abs(v) < 0.7) { const g = diTapak({ x: q.x, z: q.z, rot: q.yaw }, u < 0 ? 0.36 : -0.36, 0); n.x = g.x; n.z = g.z; n.rantau = { x: q.x, z: q.z }; }
    }
  }
  private terlihat(q: P2) {
    const c = this.camera, dx = q.x - c.position.x, dz = q.z - c.position.z, d = Math.hypot(dx, dz); if (d > 45) return false;
    c.getWorldDirection(this.arahKamera); return d < 6 || (dx * this.arahKamera.x + dz * this.arahKamera.z) / d > 0.3;
  }
  private arahKamera = new THREE.Vector3(); private ajar!: Ajar;
  private sutradara!: Sutradara; private batas: BatasPeta;

  step(dt: number) {
    const { s, hud, input, player: p } = this;
    if (this.sentuh.update(dt, this.dijeda || !!this.cermin || !!this.tas, !p.riding && !p.aksi && !p.kendali && (!this.giat || !!this.giat.k.bebas), p.riding && !p.aksi && p.bike.jenis !== 'motor')) return; // HP tegak: berhenti dulu
    if (this.cermin) return this.cermin.update(dt);
    if (this.dijeda) return this.ambil.update(dt);
    if (this.tas) return this.langkahTas(dt);
    // layar yang sedang memudar tidak bisa dijeda, jadi permintaannya ditunggu
    if (hud.started && this.bisaJeda && !hud.busyFade && (this.mintaJeda || input.hit('jeda'))) return this.jeda();
    if (this.bisaJeda && this.aman && input.hit('peta')) { this.ajar.bisa('peta'); return this.jeda('peta'); }
    if (this.bisaJeda && this.aman && input.hit('buku')) { this.ajar.bisa('buku'); return this.jeda('buku'); }
    if (input.hit('tas')) { this.bukaTas(); if (this.tas) return; }
    if (hud.started) this.lama += dt; this.larut.update(dt);
    dt *= this.aturRoda(dt);
    this.t += dt;
    // tombol yang menutup dialog tidak boleh sekaligus memicu interaksi baru
    const wasBlocking = hud.blocking; hud.update(dt, input); if (this.malamLewat) return this.langkahMalam(dt, this.malamLewat);
    if (this._lewat?.aktif && (input.hit('interaksi') || input.hit('lompat'))) this._lewat.lewati();
    this.sutradara.update(dt); if (!wasBlocking && !this.sutradara.aktif) this.bukaBab();
    const main = this.sutradara.aktif, free = !wasBlocking && !hud.blocking && !main, bebas = free && (!this.giat || this.giat.k.bebas);
    if (free) { for (const q of this.nanti) q.t -= dt; const [siap] = this.nanti.filter((q) => q.t <= 0); if (siap) { this.nanti = this.nanti.filter((q) => q !== siap); siap.fn(); } }
    if (bebas) {
      s.hour += (dt * MENIT_PER_DETIK) / 60; if (lapar(s, (dt * MENIT_PER_DETIK) / 60) || (s.perut <= 0 && (this.kosongT += dt) > 45)) { this.kosongT = 0; sfx.perut(); }
      if (this.jamLalu < s.hour && hud.started && !this.sutradara.aktif) for (const id of berjalan(s)) { const j = MISI[id].langkah[s.misi[id]]?.jam; if (j && this.jamLalu < j && s.hour >= j) { hud.toast(`Sudah jam ${jamTeks(j)}. ${tugasKini(s, id).tugas}`, 4); sfx.blip(); } } // misi yang tadi menunggu jamnya
      if (s.hour >= 18 && this.jamLalu < 18 && s.misi.utangBuTejo) this.periksa(); // waktunya bukunya ditutup
      if (!p.aksi) { const k = lewatJam(s, this.jamLalu, this.diRumah).pop(); this.jamLalu = s.hour; if (k) this.alami(k); }
    }
    this.jedaCerita = menahan(s) ? 6 : Math.max(0, this.jedaCerita - (free && !this.sapaan.aktif ? dt : 0)); if (free && !this.giat && !this.cari && !p.aksi && !hud.blocking) this.ceritaJalan();
    if (this.giat && !main && hud.started && (free || this.giat.k.terus) && !(hud.busyFade && !this.giat.k.terus)) this.giat.k.update(dt);
    this.aturBerhenti(dt, !!this.giat && !main && hud.started && !hud.blocking && !hud.busyFade && !this.sutradara.aktif);
    this.kabarkan(dt, free && !p.aksi && !this.cari); this.lewatLampu(free && !p.aksi && !this.cari && !this.ruang.aktif); this.aturPandu(); this.aturTokoh(); this.aturWargaMisi(); this.aturLapak(); this.mainan.kamera = input.yaw; p.tembus = this.sutradara.tembus; p.lelah = s.lelah; p.aturMilik(sepedaFarelAda(s)); if (bebas && p.riding && p.bike.jenis !== 'motor' && input.hit('lompat')) this.penabrak.bel(); const putar = this.batas.update(dt, bebas && !hud.blocking && !hud.busyFade && hud.started && !this.giat && !this.cari && !this.ruang.aktif && !p.aksi && !p.kendali && !this.celaka, input); p.update(dt, putar ? putar.input : bebas && !hud.blocking && (!this.giat || this.giat.k.bebas) ? input : null, putar ? putar.yaw : input.yaw);
    if (hud.started && pakaiTenaga(s, dt, { lari: p.berlari, sepeda: p.riding, air: p.pose === 'air', jalan: p.speed > 0.6, duduk: this.mainan.label === 'Berdiri', teduh: !!this.ruang.aktif, aman: main || !!this.pandu, misi: !!this.giat })) this.letih.habis();
    if (this.ruang.tudung) this.ruang.tudung.visible = !!this.meja || !!waktuMakan(s); hud.jamMakan = this.ruang.aktif === 'rumah' && !!waktuMakan(s);
    this.mainan.update(dt, this.camera.position); this.jajan.update(dt, !this.ruang.aktif && !this.sutradara.aktif && (!this.giat || !!this.giat.k.bebas));
    if (this.cari) this.jalanCari(dt, free); else this.senter.update(false, 0, 0, 0, 0, false);
    if (free && !this.giat && !this.cari && !hud.blocking) this.sambut();
    if (this.angkot && !this.angkot.update(dt)) { this.angkot.buang(); this.angkot = null; this.pamitkan('Kernet'); }
    if (this.kamar && !this.kamar.aktif && !(this.kamar.malam && (this.sutradara.aktif || this.hud.busyFade))) { this.kamar.tutup(); this.kamar = null; } this.buku.update(dt, this.sutradara.aktif && !this.giat, ('pagiMbah' in s.tamat && !bukuDibawa(s)) || sedang(s, 'pagiMbah', 'jaga') || sedang(s, 'pagiMbah', 'upah'));
    this.toples.update(hasilMarkas(s) === 'ambil');
    if (!this.ruang.aktif) this.pandu?.update(dt, free && !hud.blocking && !this.giat);
    this.sapaan.update(dt, bebas && !hud.blocking && !this.giat && !this.ruang.aktif && !this.sutradara.aktif && !this.pandu?.berbicara);
    this.tanggapan.update(dt, bebas && !hud.blocking && !hud.busyFade && hud.started && !this.giat && !this.pandu && !this.cari && !this.ruang.aktif && !this.sutradara.aktif && !p.aksi && !p.riding);
    this.titipan = this.titipan.filter((t) => t.update(dt) || (t.buang(), false)); this.mangkal.g.visible = (!this.tokoh['Mas Yanto'].pergi && (!!this.tokoh['Mas Yanto'].tempel || this.bantuan.cuci)) || this.pelarian.ditaruh;
    if (!this.pandu && !this.sutradara.aktif) this.penggiring = null; const giring = this.pandu?.p.bola ? this.pandu.p.siapa : this.penggiring;
    if (giring) { const n = this.tokoh[giring], y = n.c.root.rotation.y, l = 0.5 + Math.sin(this.t * 7) * 0.07; this.ball.giring(n.x + Math.sin(y) * l, n.z + Math.cos(y) * l); }
    this.penabrak.update(dt, bebas && !hud.blocking && !hud.busyFade && !this.cari && !this.ruang.aktif && !this.sutradara.aktif);
    this.berbagi.update(dt, free && !this.giat && !hud.blocking && !main && !this.ruang.aktif); this.obrolanLewat.update(dt, free && !this.giat && !hud.blocking && !hud.busyFade && !this.ruang.aktif && !this.sapaan.aktif && !this.pandu);
    this.tamuKetuk.update(dt); this.pintuan.update(dt, free && !this.giat && !hud.blocking && !main && !this.ruang.aktif);
    if (this.giat) this.ketuk.tahan(0.9); this.ketuk.update(dt); this.ajak.update(dt, free && !this.giat && !hud.blocking && !main && !this.cari);
    this.malamMbah.update(dt); if (!this.ruang.aktif) { this.selingan.update(dt, free && !this.giat && !hud.blocking, !!this.giat || main, !this.pandu && !this.cari && !hud.busyFade && !this.sapaan.aktif); this.temuan.update(dt, free && !this.giat && !hud.blocking && !main && !this.cari && !this.pandu && !hud.busyFade); this.bantuan.update(dt, free && !this.giat && !hud.blocking && !main && !this.cari && !this.pandu); this.duniaLuar(dt); } else { this.traffic.senyap(); if (this.sutradara.aktif || this.sutradara.sibuk) this.updateNpcs(dt); /* selama gerakan adegannya memudar badannya tetap diperbarui; tanpa itu sisanya menumpuk dan badannya melengkung */ else this.jalanTerus(dt); }
    if (bebas && s.garam && p.pos.y < -0.15 && walkHeight(p.pos.x, p.pos.z) < -0.3 && sekaliSehari(s, 'garamBasah', 0)) this.hud.gumam('Farel', 'Waduh, garamnya jangan sampai basah.', 3.5); // cuma diingatkan, tidak gagal
    if (this.celaka && !this.celaka.mulai && p.terduduk && !this.sutradara.aktif && !hud.busyFade) this.tolong();
    if (this.celaka?.mulai && !this.sutradara.aktif && !hud.busyFade) this.ruang.aktif ? this.dariPuskesmas() : this.kePuskesmas(); // adegannya dilewati selagi layar masih gelap
    if (this.antar > 0) { this.antar -= dt; this.mesinAntar.atur(this.antar > 0 ? 0.5 : 0, 0.95 + 0.1 * Math.sin(this.t * 1.7)); } p.char.plester(s.hariIni.includes('celaka'));
    if (!this.ruang.aktif) { this.ball.akhir(dt, p); this.pelempar.akhir(dt); } this.giat?.k.akhir?.(dt); this.waktuGaram.update(dt, s, this.hud, !this.sutradara.aktif && !this.hud.blocking && !this.hud.busyFade); this.sutradara.akhir(dt); this.meja?.update(dt); if (this.meja && !this.sutradara.aktif && !this.hud.busyFade) this.beresMeja(); this.bulu.update(p.char, !this.ruang.aktif && (sedang(s, 'turunBus', 'antarGaram') || (sedang(s, 'anakKota', 'keLapangan') && !this.sutradara.aktif))); if (!this.ruang.aktif) { this.pandu?.akhir(dt); this.ajak.akhir(dt); this.pelarian.akhir(); } this.sapaan.akhir(dt); if (!this.ruang.aktif) { this.keseharian.akhir(dt); this.tetangga.akhir(dt); this.pintuan.akhir(dt); this.bolaWarga.akhir(dt); } if (!this.ruang.aktif) this.pemancing.akhir(dt, this.sutradara.punya('Rizky') || this.sapaan.punya(this.tokoh.Rizky)); this.temuan.akhir(dt, !this.ruang.aktif);
    const luwes = bebas && !hud.blocking && !hud.busyFade && !p.riding && !p.aksi && !p.kendali && !this.mainan.aktif && !this.giat && !this.sapaan.aktif && !this.sutradara.sibuk && !this.jajan.sedangMakan;
    this.letih.akhir(dt, luwes, s.lelah, kepanasan(s, !!this.ruang.aktif) && s.tenaga < 0.85); this.aturRasa(dt, bebas && hud.started && !hud.blocking && !hud.busyFade && !this.sutradara.aktif, luwes);
    (this.imersi ??= new Imersi({ scene: this.scene, player: p, s, mata: this.camera.position, orang: () => this.npcs, hewan: () => [...this.chickens.letak, ...this.cats.letak], matahari: () => Math.atan2(this.sky.sun.position.x - this.sky.sun.target.position.x, this.sky.sun.position.z - this.sky.sun.target.position.z), dalam: () => !!this.ruang.aktif, adegan: () => this.sutradara.aktif || this.sutradara.sibuk || hud.busyFade, memegang: () => this.pegangan.kini !== 'kosong' || this.ball.dikuasai, bel: this.penabrak.menoleh })).update(dt, bebas && hud.started && !hud.blocking, luwes && !this.letih.aktif && !this.riang.aktif && !this.cari);
    this.aturPegangan(dt, bebas && !hud.blocking && !hud.busyFade && !p.riding && !p.aksi && (this.mainan.santai || (!p.kendali && !this.mainan.aktif)) && (!this.giat || !!this.giat.k.roda) && !this.sapaan.aktif && !this.sutradara.sibuk && !this.jajan.sedangMakan && !this.meja && p.pose !== 'air');
    if (!main && !this.sutradara.aktif) for (const n of Object.keys(this.tokoh)) if (TAMU_LAKON.has(n) && !this.tamuMisi.has(n) && !this.terlihat(this.tokoh[n])) this.pamitkan(n);
    this.bebasMain = free && !hud.blocking && !p.aksi; this.interact(dt, free && !this.giat && !hud.blocking);
    const pandu = this.tokoh[this.pandu?.p.siapa ?? ''], target = pandu ?? this.sedangJalan(this.titikTugas); // yang diikuti baru ditandai kalau Farel tertinggal
    this.marker.visible = !!target && !(pandu && Math.hypot(pandu.x - p.pos.x, pandu.z - p.pos.z) < 8) && (!this.giat || !!this.giat.k.titik) && hud.started && !hud.adegan && !hud.tahan && !hud.pembicara;
    if (target) { this.marker.position.set(target.x, Math.max(0, terrainHeight(target.x, target.z)) + 2.5 + Math.sin(this.t * 3) * 0.14, target.z); this.marker.rotation.y = this.t * 1.6; }
    this.ajar.update(dt, hud.started && bebas && !hud.blocking && !hud.busyFade && !this.sutradara.aktif && !p.aksi, this.giat?.k.ajar, this.giat || this.ruang.aktif ? null : target);
    if (perluPeriksa(s) && !this.meja && !this.sutradara.aktif) this.periksa(); hud.kenalkan(...badanDikenalkan(s, this.giat?.k.ajar === 'lari' || (bebas && sedang(s, 'turunBus', 'ayam') && !!this.giat))); hud.status(s); hud.map(p.pos.x, p.pos.z, p.yaw, target, this.penanda, this.letakSepedaku, s.tamat);
    if (free && this.penanda && Math.hypot(this.penanda.x - p.pos.x, this.penanda.z - p.pos.z) < SAMPAI) { this.penanda = null; hud.toast('Sampai di penandamu'); }
    this.moveCamera(dt); this.kameraMain.luncur(this.sutradara, this.camera, p.pos, !!this.ruang.aktif, dt); this._lewat?.kamera(this.lihat, dt); this.sky.update(s.hour, p.pos, s.day); p.char.lepasAlas(this._lewat?.aktif ? this._lewat.telanjang : !!this.ruang.aktif || this.rumahTejo.telanjang); this.ruang.update(this.sky.malam, this.sky.cakrawala, p.pos, this.sky.sun.castShadow);
    this.bulatan.atur(this.ruang.aktif ? null : this.kaki());
    (this.jejak ??= new Jejak(this.scene, this.mangkal.g)).update(dt, p, this.camera, !!this.ruang.aktif); (this.udara ??= new Udara(this.scene)).update(dt, p.pos, this.camera, s.hour, s.day, this.sky, !!this.ruang.aktif);
    this.suara.update(dt, s.hour, p, input.yaw, !!this.ruang.aktif, s.day); this.suaraKampung.update(dt, hud.started && !hud.blocking && !hud.busyFade && !this.sutradara.aktif && !this.sapaan.aktif && !this.cari && !this.celaka, this.sutradara.aktif, !!this.ruang.aktif);
    input.endFrame();
    this.sejakSimpan += dt; if (this.aman && (this.sejakSimpan > SIMPAN_TIAP || this.tanda !== this.tandaKini())) this.simpanOtomatis();
  }

  private pegangan!: Pegangan; private roda = new LayarRoda(); /** Lama tombol Roda Mainan ditekan. -1 = tidak. */ private rodaT = -1; private lambat = 1;
  private get tangan() { return { dalam: !!this.ruang.aktif, sepeda: this.player.riding, makan: this.jajan.sedangMakan }; }
  /** Ketuk = lihat HUD sebentar, tahan = buka roda. Mengembalikan laju dunia: melambat selama rodanya terbuka. */
  private aturRoda(dt: number): number {
    let buku: 'utang' | 'keping' | null = null; const { input, hud, roda, s } = this, boleh = hud.started && !hud.blocking && !this.celaka && !hud.busyFade && !this.sutradara.aktif && (!this.giat || !!this.giat.k.roda) && !this.player.aksi && (!this.mainan.aktif || this.mainan.santai);
    if (input.hit('mainan') && hud.started) this.rodaT = 0;
    if (this.rodaT >= 0) {
      input.memilih = boleh; const { x, y } = input.arahRoda;
      if (!boleh) { roda.tutup(); if (!input.held('mainan')) this.rodaT = -1; }
      else if (input.held('mainan')) { this.rodaT += dt; if (!roda.terbuka && (this.rodaT > TAHAN_RODA || Math.hypot(x, y) > 30)) { roda.buka(s, this.tangan, this.pegangan.kini, this.ajar.cari); hud.prompt(null); } if (roda.terbuka) roda.arah(input.arahRoda.x, input.arahRoda.y); }
      else {
        if (roda.terbuka) { roda.arah(x, y); const n = roda.tutup(); if (n) { if (n !== 'kosong') this.ajar.bisa('roda'); if (n === 'senter') this.ajar.bisa('senter'); if (n === 'bukuUtang') buku = 'utang'; else if (n === 'bukuKeping') buku = 'keping'; else if (n === 'bekal') { const q = this.s.bekal[0]; if (q) { this.s.bekal.splice(0, 1); this.pegang('kosong'); this.jajan.makan(q.n, q.sisa); this.periksa(); } } else this.pegang(n); } } else if (layar.sentuh && this.pegangan.kini !== 'kosong') this.pakaiMainan(); else { hud.intip(); if (!layar.sentuh && !this.ajar.sudah('roda')) hud.toast(`Tahan ${tulisanTombol('mainan')} untuk memilih barang.`, 2.5); }
        this.rodaT = -1; input.memilih = false; if (buku) this.jeda(buku);
      }
    }
    this.ajar.rodaBuka = roda.terbuka; this.lambat += ((roda.terbuka ? LAMBAT : 1) - this.lambat) * Math.min(1, dt * 14); return this.lambat > 0.99 ? 1 : this.lambat;
  }
  private pegang(n: Pegang) { if (n === this.pegangan.kini) return; this.pegangan.kini = n; this.pegangan.menyala = true; this.sentuh.bawa(n); if (n === 'kelereng') sfx.kelereng(0.2); }
  private pakaiMainan() {
    const g = this.pegangan, { hud, s, player: p } = this; if (g.sibuk || !this.bebasMain || this.sapaan.aktif) return; this.ajar.bisa('pakai');
    if (g.kini === 'kelereng') { const q = this.spots.find((q) => q.x === PLACES.kelereng.x && q.z === PLACES.kelereng.z); if (q && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < q.r && q.label()) return q.use(); }
    if (g.kini === 'jagung') { const misi = !!this.giat?.k.roda; if (!misi && !g.adaAyam()) return hud.toast('Nggak ada ayam di dekat sini. Sayang jagungnya.', 2.6); if (!g.pakai()) return; tebar(s, misi); this.senangkan('beriAyam'); return; }
    if (g.kini === 'permen') { if (!s.permen) return hud.toast('Yang ini ditunggu di markas.', 2.6); if (g.pakai()) { s.permen--; sfx.blip(); } return; }
    if (g.kini === 'bel') { if (this.temuan.dekatSepeda) return this.temuan.belKeSepeda(); if (g.pakai()) sfx.belKuno(); return; }
    if (g.kini === 'mobil') { if (g.pakai()) mainkan('klik', { vol: 0.35 }); return; }
    g.pakai();
  }
  /** Sesudah badan Farel digerakkan. Yang sudah habis atau tidak cocok lagi disimpan sendiri. */
  private aturPegangan(dt: number, boleh: boolean) {
    const g = this.pegangan, { s, hud } = this; if (g.kini !== 'kosong' && !g.sibuk && (!punya(s, g.kini) || (g.kini === 'senter' && !this.ruang.aktif && alasan(s, 'senter', { dalam: false, sepeda: false, makan: false })))) this.pegang('kosong');
    if (boleh && this.input.klik.baru && this.rodaT < 0 && !this.ball.dikuasai) this.pakaiMainan(); g.akhir(dt, boleh && !(this.ruang.aktif && g.kini !== 'kelereng' && g.kini !== 'gimbot')); this.ajar.pegang = g.kini !== 'kosong' && boleh; this.ajar.adaMainan = adaMainan(s);
    if (g.kini === 'gimbot' && boleh && !g.sibuk && !this.tas && this.aman) { this.pegang('kosong'); this.sapaan.tutup(); this.berhenti(); this.tas = new LayarGimbot(s); } // begitu sampai di depan matanya, gamenya mulai
    if (boleh && !this.ruang.aktif && gimbotNyala(s) && !s.ajar.gimbot && !this.giat && !this.pandu) { s.ajar.gimbot = 1; hud.toast(`Ada baterai di tasmu. Pasti dari Mbah. Gimbotnya nyala lagi! Tahan ${layar.sentuh ? 'tombol mainan' : tulisanTombol('mainan')}, lalu pilih gimbotnya.`, 6); }
    if (boleh && senterTitipan(s) && !this.ruang.aktif) { s.senter = true; hud.toast('Ada senter di tasmu. Pasti dari Mbah.', 5); }
    if (boleh && bukuDibawa(s) && sekaliSehari(s, 'tahuBukuUtang', 0)) hud.toast(`Buku utangnya kamu bawa. Tahan ${layar.sentuh ? 'tombol mainan' : tulisanTombol('mainan')}, lalu pilih bukunya.`, 5);
  }
  // ---------- honor dan senang ----------
  private honor = new JejakHonor(); private rasa = new Perasaan(); private riang!: Riang;
  /** Sesuatu yang menyenangkan atau menyedihkan baru terjadi. Berbagi jajan nanti memanggil ini dengan 'berbagi'. */
  senangkan(p: Peristiwa) { this.rasa.catat(this.s, p); }
  private adaTeman(r: number) { const p = this.player.pos; return (['Rangga', 'Dafa', 'Rizky', 'Nabila'] as const).some((t) => { const n = this.tokoh[t]; return !n.pergi && Math.hypot(n.x - p.x, n.z - p.z) < r; }); }
  /** `bebas` = tidak ada adegan atau dialog. `luwes` = badannya juga sedang tidak dipakai apa pun. */
  private aturRasa(dt: number, bebas: boolean, luwes: boolean) {
    const { s, player: p } = this, tanda = this.honor.periksa(dt, s.timbangan, bebas && !this.giat); if (tanda) this.hud.honor(...tanda);
    if (bebas) this.rasa.langkah(s, { dt, jam: (dt * MENIT_PER_DETIK) / 60, orang: this.npcs.some((n) => !n.pergi && Math.hypot(n.x - p.pos.x, n.z - p.pos.z) < 5), berayun: this.mainan.label === 'Turun dari ayunan', jatuh: p.aksi?.tahap === 'jatuh' });
    this.riang.akhir(dt, luwes && !this.letih.aktif && !s.lelah && !this.pandu && !this.cari && !this.ball.dikuasai && p.pose !== 'air', suasana(s));
  }
  private kosongT = 0; private bulatan = new Bulatan(this.scene); private jejak: Jejak | null = null; /** Hal-hal kecil di badan Farel dan sekitarnya: lihat game/imersi.ts. */ private imersi: Imersi | null = null; private udara: Udara | null = null;
  /** Letak bayangan bulat: Farel dulu, lalu warga yang dekat. */
  private *kaki(): Generator<Bulat> {
    const p = this.player.pos, polos = !this.sky.sun.castShadow, v = new THREE.Vector3(), dekat = (q: { x: number; z: number }, r: number) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    if (this.imersi) yield* this.imersi.tapak();
    /** Satu lonjong per telapak. Semakin tinggi kakinya terangkat, semakin tipis. */
    const orang = function* (c: Rig, lebar: number): Generator<Bulat> {
      const r = c.root, y = walkHeight(r.position.x, r.position.z); if (polos) yield [r.position.x, y, r.position.z, lebar, lebar, 0, 0.45];
      for (const n of ['L', 'R'] as const) {
        const b = c.tulangKaki(n); if (!b) continue; b.updateWorldMatrix(true, false); v.setFromMatrixPosition(b.matrixWorld); const e = b.matrixWorld.elements, yaw = r.rotation.y, h = Math.max(walkHeight(v.x, v.z), pijakan(v.x, v.z, v.y) ?? -9), naik = v.y - h - c.mata;
        if (e[0] || e[1]) yield [v.x + Math.sin(yaw) * 0.045, h, v.z + Math.cos(yaw) * 0.045, 0.145, 0.23, yaw, 0.95 * Math.max(0, 1 - Math.max(0, naik) / 0.22)];
      }
    };
    yield* orang(this.player.char, 0.36); for (const { c } of this.npcs) if (c.root.visible && dekat(c.root.position, 26)) yield* orang(c, 0.42);
    for (const b of this.player.sepeda) { const q = b.root, { x, y, z } = q.position; if (!q.visible || !dekat(q.position, 26)) continue; const a = q.rotation.y; for (const s of b.jenis === 'becak' ? [-0.5, 0.75] : [-0.5, 0.5]) yield [x + Math.sin(a) * s, y, z + Math.cos(a) * s, b.jenis === 'becak' ? 0.42 : 0.1, 0.26, a, 0.75]; }
    for (const q of this.chickens.letak) if (dekat(q, 20)) yield [q.x, q.y, q.z, 0.13, 0.16, 0, 0.6];
  }
  private posLalu = new THREE.Vector3(); private kataT = new Map<string, number>();
  /** Kecelakaan yang sedang berjalan: dari jatuhnya sampai keluar dari puskesmas. */
  private celaka: { j: NonNullable<KejadianJalan['tabrak']>; b: Tunggangan | null; mulai: boolean } | null = null; private antar = 0; private mesinAntar = new Loop('mobil');
  private tolong() {
    const c = this.celaka!, { g, jenis, look, orang } = c.j, m = jenis === 'motor' ? { P: 0.95, L: 0.35 } : { P: MOBIL[jenis].z[1], L: MOBIL[jenis].w }; c.mulai = true; this.hud.prompt(null); this.hud.gumam(null); this.mainan.berhenti(); this.batalKetuk(); this.lepasPandu();
    if (orang[0]) orang[0].visible = false; this.sutradara.mulai(adeganJalan(jenis, look, { x: g.position.x, z: g.position.z, yaw: g.rotation.y, ...m }, { x: this.player.pos.x, z: this.player.pos.z }), () => {});
  }
  private kePuskesmas() {
    const c = this.celaka; if (!c) return; this.antar = 2.4; this.mesinAntar.atur(0.5, 0.95);
    this.hud.fade('Dibawa ke Puskesmas...', () => {
      const p = this.player, { s, tokoh } = this, lagi = s.hariIni.includes('celaka'), b = c.b; s.celaka++; this.traffic.beku = false; if (c.j.orang[0]) c.j.orang[0].visible = true;
      for (const n of [...Object.values(KATA_SOPIR).map(([q]) => q), 'Ibu warga']) this.pamitkan(n);
      if (b) { const { x, z } = b.root.position, q = tepiJalan(x, z, (u, v) => !pointBlocked(u, walkHeight(u, v) + 0.4, v, 0.6)) ?? { x, z, yaw: b.root.rotation.y }; p.parkBike(q.x, q.z, q.yaw, b); } // dipinggirkan warga
      this.ruang.masuk('puskesmas'); diRanjang(p); Object.assign(tokoh.Mbah, { duduk: undefined, tempel: undefined, bicara: undefined, pose: 'diam' }); tokoh.Mbah.c.dudukan = null;
      this.sutradara.mulai(adeganPuskesmas(s.celaka, lagi), () => {}); for (const n of ['Mbah', 'Bu Bidan']) if (tokoh[n]) diDalam(tokoh[n].c.root, true);
    }, 1.9);
  }
  private dariPuskesmas() {
    this.hud.fade('', () => {
      const p = this.player, { s, tokoh } = this, q = DENAH.puskesmas, ke = diTapak(q.tapak, ...q.luar); diDalam(tokoh.Mbah.c.root, false); this.pamitkan('Bu Bidan'); this.ruang.keluar(); this.celaka = null; p.pincang = 120;
      const malam = (s.hour = Math.min(s.hour + 1, JAM.ngantuk - 0.1)) >= JAM.magrib && !berizin(s), di = malam ? PLACES.rumah : ke; p.teleport(di.x, di.z); p.pose = 'diam'; p.yaw = malam ? Math.PI : q.tapak.rot; this.input.yaw = p.yaw + Math.PI; this.camDist = this.input.dist; this.aturTokoh(true);
      this.hud.toast(malam ? 'Sudah magrib. Kamu pulang bareng Mbah, pelan-pelan.' : 'Lututmu diplester. Belum bisa lari dulu sebentar.', 4.5);
    });
  }
  /** Kendaraan yang melihat Farel, membunyikan klakson, dan menyentuhnya. */
  private laluLintas(dt: number) {
    const p = this.player, { traffic, giat, sutradara } = this, sibuk = sutradara.aktif || this.hud.blocking || this.hud.busyFade || !!p.aksi || !!p.kendali || !!giat || !!this.cari, jauh = !!giat && !giat.k.bebas && !giat.k.arah;
    traffic.sepi = sutradara.sepi || !!giat?.k.sepi; traffic.kosong = giat?.k.arah ?? 0;
    let vx = dt > 0 ? (p.pos.x - this.posLalu.x) / dt : 0, vz = dt > 0 ? (p.pos.z - this.posLalu.z) / dt : 0; if (Math.hypot(vx, vz) > 25) vx = vz = 0; // baru dipindahkan
    this.honkT -= dt; const j = traffic.update(dt, jauh ? null : { x: p.pos.x, z: p.pos.z, vx, vz, lingkar: p.lingkar, naik: p.riding }, sibuk || this.batas.aktif);
    if (j.klakson && this.honkT < 0) { this.honkT = 0.6; sfx.honk(j.klakson.pos, j.klakson.motor); }
    if (j.dorong && !sibuk) { const { x, z } = j.dorong, l = Math.hypot(x, z) || 1, v = Math.min(0, (p.vel.x * x + p.vel.z * z) / l); p.pos.x += x; p.pos.z += z; p.vel.x -= (v * x) / l; p.vel.z -= (v * z) / l; }
    if (j.tabrak && !sibuk) { const b = p.riding ? p.bike : null; if (p.tertabrak(j.tabrak.akibat, j.tabrak.arah) === 'luka') { this.celaka = { j: j.tabrak, b, mulai: false }; traffic.beku = true; this.sapaan.tutup(); } }
    if (j.klakson?.panjang) this.nanti.push({ t: 0.35, fn: () => sfx.honk(j.klakson!.pos, j.klakson!.motor) });
    // sopirnya bicara dari balik kemudi, kecuali Farel sedang mengobrol
    if (j.kata && !sibuk && !this.sapaan.aktif && !this.pandu?.berbicara) {
      const { jenis, apa } = j.kata, [nama, kata] = KATA_SOPIR[jenis], teks = kata[apa]; if (apa === 'omel3') sekaliSehari(this.s, 'halangiJalan', -1);
      if ((this.kataT.get(teks) ?? -99) < this.t - 25) { this.kataT.set(teks, this.t); this.hud.gumam(nama, teks, 4); }
    }
    this.posLalu.copy(p.pos);
  }
  /** Lalu lintas, hewan, bola, dan warga. Berhenti selama pemain di dalam ruangan. */
  private duniaLuar(dt: number) {
    const p = this.player;
    this.laluLintas(dt);
    if (!p.kendali && !this.sutradara.tembus && (!this.giat || this.giat.k.bebas)) { resolveCircle(p.pos, 0.3, Infinity); /* bangku diurus player.ts */ if (!p.aksi || p.aksi.tahap === 'rem') this.tahanMotor(); }
    const mainBola = this.hud.started && !this.sutradara.aktif && !this.hud.blocking && !this.hud.busyFade && (!this.giat || !!this.giat.k.bebas); if (this.sutradara.aktif || this.hud.busyFade) this.ball.sandalBalik(); this.ball.update(dt, p, mainBola, this.input); this.pelempar.update(dt, p.pos, mainBola && (!this.giat || !!this.giat.k.bola) && !this.pandu); this.crabs.update(dt, p); this.fishes.update(dt, this.t, p); this.chickens.update(dt, p, this.t, this.s.hour); this.cats.update(dt, p, this.t, this.s.hour); this.world.update(dt, this.camera.position);
    this.pemancing.update(dt, this.sutradara.aktif); this.keseharian.update(dt); this.reaksi.update(dt); this.tetangga.update(dt); this.bolaWarga.update(dt); this.jajan.pulang.update(dt); this.pulangRusdi.update(dt); this.aturWarung(); this.updateNpcs(dt); this.jajan.pulang.akhir(dt); this.pulangRusdi.akhir(dt); this.ojek?.update(dt); this.pelarian.update(dt); this.isiGudang.update(dt, this.s); this.rumahTejo.update(dt); this.sky.mendung = this.rumahTejo.mendung; this.natal.atur(suasanaNatal(this.s)); this.tamuNatal.update(dt, suasanaNatal(this.s)); this.rumahHidup.update(dt, this.sky.malam, this.camera.position); this.isiWarung.update(dt, this.camera.position, this.sisaBarang); this.isiWarung.tanggal(this.s.day); this.ruang.dinding.tanggal(this.s.day);
  }
  private pulangRusdi!: PulangRusdi; private sisaBarang = (n: NamaBarang) => stok(this.s, n);

  private wargaLangsung() { this.temuan.langsung(); this.tetangga.langsung(); this.aturWarung(true); this.aturWargaMisi(true); }
  /** Warung buka sejak ada yang menjaga, dan tutup setelah jamnya habis dan penjaganya pergi. */
  private papan = false; /** Mbah sedang memasang papannya di dalam adegan. */
  private aturWarung(langsung = false) {
    const j = this.s.hour, luar = j < WARUNG_BUKA || j >= WARUNG_TUTUP, jaga = this.warungBuka || !!this.giat || this.sutradara.aktif || this.pandu?.p.siapa === 'Mbah' || (['jaga', 'permen'] as const).some((k) => kini(this.s, 'kegiatan')?.isi.nama === k) || Math.hypot(this.tokoh.Mbah.x - TEMPAT.warung.x, this.tokoh.Mbah.z - TEMPAT.warung.z) < 6 && !this.tokoh.Mbah.pergi;
    const m = this.tokoh.Mbah, belumBalik = this.warungTutup && 'utangYanto' in this.s.misi && (m.pergi || Math.hypot(m.x - TEMPAT.warung.x, m.z - TEMPAT.warung.z) > 6); // sesudah dari gudang
    if (!this.sutradara.aktif) this.papan = false; const tutup = this.papan ? true : mbahDiGudang(this.s) || belumBalik ? !this.sutradara.aktif || this.warungTutup : jaga ? false : luar ? true : langsung ? false : this.warungTutup; if (tutup === this.warungTutup && !langsung) return; this.warungTutup = this.sky.warungTutup = tutup; this.rumahHidup.warung(tutup, langsung);
  }

  /** Anak yang boleh mengambil bola keluar: bukan yang sedang duduk, mengobrol, atau pulang. */
  private bolaWarga!: BolaWarga;
  private pelempar = new PelemparBola(() => this.ball, () => [...(['Rangga', 'Dafa', 'Rizky', 'Nabila'] as const).map((t) => this.tokoh[t]), ...this.npcs.filter((n) => n.sapa === 'anak')].filter((n) => !n.pergi && !n.duduk && !n.tempel && !n.patuh && !n.ke && !n.jalan && !this.sapaan.punya(n) && !this.bolaWarga.punya(n)));
  private *dekatBola(): Generator<P2> { const { x, z } = this.ball.pos; for (const n of this.npcs) if (!n.pergi && !n.tempel && !this.pelempar.punya(n) && Math.abs(n.x - x) < 1 && Math.abs(n.z - z) < 1) yield n; }
  private naikSejak = 0; /** Farel sedang digerakkan pemain, juga selama kegiatan. */ private bebasMain = false;
  private interact(dt: number, free: boolean) {
    const p = this.player, { hud, input } = this;
    if (this.giat && !this.giat.k.bebas) return; // tulisan tombolnya milik kegiatan
    if (this.giat?.k.label !== undefined) { this.ball.kendali(dt, input, hud, p, false); return hud.prompt(this.bebasMain ? this.giat.k.label : null); } // tombolnya diurus kegiatan itu
    const latih = this.giat?.k.bola; if (latih) { this.ball.kendali(dt, input, hud, p, latih.boleh && this.bebasMain); return hud.prompt(this.bebasMain ? latih.label : null); }
    const aksi = this.giat?.k.tombol; if (aksi?.use) { this.ball.kendali(dt, input, hud, p, false); const label = this.bebasMain && !p.aksi ? aksi.label : null; hud.prompt(label); if (label && input.hit('interaksi')) aksi.use(); return; }
    if (!free || p.aksi || this.sapaan.berjual) { this.ball.kendali(dt, input, hud, p, false); const t = this.bebasMain ? this.giat?.k.tombol : null; return hud.prompt(t?.label ?? null, false, t?.redup); }
    if (this.mainan.aktif) { const tunggu = this.mainan.label === 'Berdiri' && this.bisaTungguMbah; hud.prompt(tunggu ? 'Tunggu Mbah' : this.mainan.label); if (input.hit('interaksi')) tunggu ? this.tungguMbah() : this.mainan.tekan(); return; }
    let label: string | null = null, use: (() => void) | null = null, best = 1;
    if (!p.riding) this.naikSejak = this.t; const diam = p.riding && this.t - this.naikSejak > KENDARA; // tombolnya tetap berfungsi, tulisannya saja yang hilang
    if (p.riding) { label = `Turun dari ${p.bike.jenis}`; use = () => p.naikTurun(); best = 0.75; }
    else if (!this.ruang.aktif) {
      const crab = this.crabs.near(p.pos);
      if (crab) { label = 'Tangkap yuyu'; best = 0; use = () => { if (this.penuh('yuyu')) return; const o = crab.g; this.crabs.take(crab); this.tangkap('yuyu', o.position.clone(), o.scale.x, () => { this.s.kepiting++; hud.toast('Dapat yuyu!'); }); }; }
      const ayam = p.grounded ? this.chickens.calon(p.pos) : -1; if (ayam >= 0 && best > 0.2) { best = 0.2; label = 'Tangkap ayam'; use = () => this.tangkapAyam(ayam); }
      const { b, d } = p.sepedaDekat((q) => bolehNaik(this.s, q === p.milik));
      if (d / 1.4 < best) { best = d / 1.4; label = 'Naik sepeda'; use = () => p.naikTurun(b); }
    }
    if (!p.riding) { const m = this.mainan.cari(this.ruang.aktif, (x, z) => this.npcs.some((n) => n.duduk && !n.pergi && Math.hypot(n.x - x, n.z - z) < 0.75)); if (m && m.d < best) { best = m.d; label = m.label; use = m.use; } }
    const k = kini(this.s, 'kegiatan');
    const tunda = !!k && this.ditunda === k.id + k.isi.nama; if (k && (k.isi.label || tunda) && k.di && !this.ruang.aktif && !p.riding && Math.hypot(k.di.x - p.pos.x, k.di.z - p.pos.z) < Math.min(k.isi.r, tunda ? 14 : 99)) { best = 0; label = k.isi.label ?? 'Lanjutkan lagi'; use = () => this.mulaiGiat(k.id, k.isi.nama); }
    if (!this.ruang.aktif) for (const n of this.npcs) if (n.sapa && !n.pergi && !this.sapaan.punya(n) && !this.ketuk.punya(n)) { const d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z) / (p.riding ? 2.6 : 2); if (d < best) { best = d; label = this.reaksi.label(n) ?? labelSapa(this.s, this.kunciWarga(n)); use = () => this.sapa(n); } }
    for (const q of this.spots) {
      if (q.ruang !== this.ruang.aktif) continue;
      const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z) / q.r * (q.misi?.() ? 0.3 : 1); if (d >= best) continue; // orang yang dituju misi didahulukan
      const l = q.label(); if (!l) continue; best = d; label = l; use = q.use;
      if (p.riding && BELANJA.test(l)) { label = `Turun, lalu ${l[0].toLowerCase()}${l.slice(1)}`; use = () => p.naikTurun(); } // menyapa boleh dari atas sepeda, membeli tidak
    }
    // bola di kaki memakai tombol yang sama; urusan misi tetap didahulukan
    const milikMisi = !!use && this.spots.some((q) => q.use === use && q.misi?.()), bola = this.ball.dikuasai && !milikMisi; this.ball.kendali(dt, input, hud, p, bola);
    if (bola) return hud.prompt(TENDANG, this.ajar.hafal(TENDANG));
    hud.prompt(diam && best === 0.75 && !layar.sentuh ? null : label, !!label && this.ajar.hafal(label));
    if (use && input.hit('interaksi')) { hud.prompt(null); this.ajar.pakai(label!); use(); }
  }

  /** Nama tetap tiap warga, dipakai untuk mencatat siapa yang sudah mendengar kabar. */
  private kunciWarga(n: Npc) { return n.kunci ?? `Warga ${this.npcs.filter((q) => q.sapa).indexOf(n)}`; }
  /** Sama, juga untuk penjual dan tokoh cerita. null = orang lewat. */
  private namaNpc(n: Npc): string | null { return n.kunci ?? (n.sapa ? this.kunciWarga(n) : Object.keys(this.tokoh).find((t) => t !== 'Warga' && this.tokoh[t] === n) ?? null); }
  /** Orang ini boleh menanggapi tabrakan sekarang: misi dan adegan selalu didahulukan. */
  private bolehTanggap(n: Npc) { const t = TOKOH.find((q) => this.tokoh[q] === n); return t ? this.leluasa(t) && !obrolan(this.s, t) : !this.sutradara.aktif && !this.hud.blocking && !this.hud.busyFade && !this.ruang.aktif && !this.cari && !this.pandu && !(this.giat && !this.giat.k.bebas) && !this.pelempar.punya(n); }
  /** Yang sedang melihat Farel: dekat, menghadap ke arahnya, dan tidak terhalang tembok. */
  private saksi(): string[] {
    const p = this.player.pos, rt = this.tokoh['Pak RT'], lihat = (n: Npc) => {
      const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz); if (n.pergi || d > 14 || (d > 3 && Math.abs(wrap(Math.atan2(dx, dz) - n.yaw)) > 1.3)) return false;
      const a = walkHeight(n.x, n.z) + 1.3, b = p.y + 1; for (let t = 0.4; t < d - 0.4; t += 0.25) if (pointBlocked(n.x + (dx * t) / d, a + ((b - a) * t) / d, n.z + (dz * t) / d, 0.02)) return false; return true;
    };
    return sebaran([...this.npcs.filter((n) => n.sapa && lihat(n)).map((n) => this.kunciWarga(n)), ...(rt && lihat(rt) ? ['Pak RT'] : [])], this.npcs.filter((n) => n.sapa).map((n) => this.kunciWarga(n)), this.s.day);
  }
  /** Sepeda menabrak orang. `penabrak.saatMenabrak` = titik sambung gerak jatuh warga. */
  penabrak!: Penabrak;
  private pasangPenabrak() { this.penabrak = new Penabrak({
    s: this.s, player: this.player, hud: this.hud, sapaan: this.sapaan, orang: () => this.npcs, kunci: (n) => (n.sapa ? this.kunciWarga(n) : TOKOH.find((t) => this.tokoh[t] === n) ?? null), nama: (n) => this.namaNpc(n),
    panggil: (n) => { const t = TOKOH.find((q) => this.tokoh[q] === n); if (!t) this.tokoh[n.sapa ? 'Warga' : 'Orang'] = n; return t ?? (n.sapa ? 'Warga' : 'Orang'); },
    bermisi: (n) => { const t = TOKOH.find((q) => this.tokoh[q] === n); return !!n.dipegang || !!n.patuh || (!!t && (!!obrolan(this.s, t) || this.pandu?.p.siapa === t)); },
    sibuk: () => !!this.giat,
  });
    this.penabrak.saatMenabrak = ({ n, akibat }) => { if (akibat !== 'jatuh') return; const arah = this.player.yaw; if (!this.reaksi.tabrak(n, arah, true) && !n.duduk && !n.c.sedangJatuh) n.c.jatuh(arah); return LAMA_JATUH; };
  }
  /** Menyapa warga. Balasannya mengikuti cara mereka memandang Farel. */
  private sapa(n: Npc) {
    tindakan(this.s, 'sapa'); this.tokoh.Warga = n; const c = sikap(this.s, this.kunciWarga(n)), anak = n.sapa === 'anak', bapak = n.sapa === 'bapak', jam = this.s.hour;
    const jawab = anak ? (c === 'geng' ? 'Bang Farel lewat, minggir...' : 'Bang, nanti main bareng, ya!') : bapak ? (c === 'jujur' ? 'Eh, Farel! Sini, mampir dulu, Le!' : c === 'geng' ? 'Hm. Ya.' : 'Mari, Le.') : c === 'jujur' ? 'Eh, Farel! Mampir, Nak!' : c === 'geng' ? 'Oh. Iya.' : 'Mari, Nak.';
    this.reaksi.sapa(n, this.kunciWarga(n), jawab, c, anak ? null : { siapa: 'Farel', teks: bapak ? 'Permisi, Pak!' : jam < 11 ? 'Pagi, Bu!' : jam < 15 ? 'Siang, Bu!' : jam < 18 ? 'Sore, Bu!' : 'Malam, Bu!', klip: 'lambai', mood: 'senang' }); kenalan(this.s, this.kunciWarga(n));
  }
  /** Komentar warga saat Farel lewat, sekali sehari, setelah namanya mulai dikenal. */
  private komentar(n: Npc) {
    if (n.sapa === 'ibu' && perluDiingatkan(this.s) && !this.hud.blocking && !this.giat && !this.cari && !this.pandu && !this.sapaan.aktif && !this.sutradara.aktif && sekaliSehari(this.s, 'diingatkan', 0)) return this.hud.gumam(sebutan(this.s, this.kunciWarga(n)), 'Dicari Mbahmu, tuh, di warung.', 3.5);
    const c = sikap(this.s, this.kunciWarga(n)); if (c === 'seimbang' || this.hud.blocking || this.giat || this.cari || this.pandu || this.sapaan.aktif || this.reaksi.label(n)) return;
    const bapak = n.sapa === 'bapak', [nama, kata] = n.sapa === 'anak' ? (c === 'geng' ? ['gumamAnak', 'Bang Farel lewat, minggir...'] : ['', '']) : c === 'geng' ? ['gumamWarga', bapak ? 'Itu dia anaknya. Jangan keras-keras.' : 'Sst... itu anaknya datang.'] : ['gumamWarga', bapak ? 'Eh, Farel! Sini, mampir dulu, Le!' : 'Eh, Farel! Mampir, Nak!'];
    if (nama && sekaliSehari(this.s, nama, 0)) this.hud.gumam(sebutan(this.s, this.kunciWarga(n)), kata, 3.5);
  }
  /** Warga biasa yang tidak digambar: di layar sudah cukup banyak yang lebih dekat. */ private takDigambar = new Set<Npc>(); private gambarT = 0;
  private batasiGambar(dt: number) {
    if ((this.gambarT -= dt) > 0) return; this.gambarT = 0.4; const c = this.camera.position, l = (n: Npc) => Math.hypot(n.x - c.x, n.z - c.z); this.takDigambar.clear();
    const q = this.npcs.filter((n) => n.sapa && !n.pergi && !n.patuh && !n.dipegang && this.terlihat(n)); if (q.length > DIGAMBAR) for (const n of q.sort((a, b) => l(a) - l(b)).slice(DIGAMBAR)) if (l(n) > 18) this.takDigambar.add(n);
  }
  private updateNpcs(dt: number) {
    const p = this.player.pos, jam = this.s.hour, tidur = jam >= WARGA_PULANG || jam < WARGA_KELUAR;
    const jaga = this.ball.keeper.root; if (tidur) jaga.visible = false; else if (!jaga.visible && !this.terlihat(this.ball.kiper)) jaga.visible = true; /* pagi harinya kembali */ this.traffic.pejalan = []; this.susunHalangan(); this.batasiGambar(dt);
    this.jagaPintu();
    for (const n of this.npcs) {
      if (n.pintu) this.lewatPintu(n, dt); if (!n.bukaan) n.c.root.scale.z = n.c.root.scale.x;
      if (n.pergi) { this.hilangDiPintu(n, dt); continue; }
      if (!n.luar) { n.luar = true; const i = this.sutradara.aktif ? -1 : this.bukaanRumah(n); n.bukaan = i < 0 ? undefined : { i, t: 0, keluar: true }; }
      const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz); let pose = n.pose, want = n.yaw;
      if (n.sapa && d < 4.5 && this.hud.started) this.komentar(n);
      if (!n.ke) n.lewat = undefined; // jalur sisa tidak dipakai lagi
      if (n.bukaan) { pose = 'jalan'; want = n.yaw; } // baru melangkah keluar dari balik dinding
      else if (n.ke && !n.c.sedangJatuh) {
        const ex = n.ke.x - n.x, ez = n.ke.z - n.z, l = Math.hypot(ex, ez), v = n.laju ?? 1.5; if (l < 0.12) n.ke = undefined; else if (this.antrePintu(n)) { pose = 'diam'; n.lewat = undefined; }
        else if (!this.sutradara.aktif && !n.lari && !n.mundur && (!this.giat || !!this.giat.k.bebas) && !this.pelempar.punya(n)) {
          // sesudah adegan atau saat mencari Farel: memutari benda dan selokan
          if (n.lewat?.ke !== n.ke) n.lewat = { ke: n.ke, titik: this.cari ? [] : this.lewatDaun(n, n.ke) ?? (terpotong(n, n.ke) && !bukaanWarung(n, n.ke) ? memutari(n, n.ke, (q) => tepi(q) || resolveCircle({ ...q }, 0.3)) : this.celah(n, n.ke)) };
          const t = n.lewat.titik; while (t.length > 1 && Math.hypot(t[0].x - n.x, t[0].z - n.z) < 0.5) t.shift();
          pose = this.melaju(n, t.length > 1 ? t[0] : n.ke, v, dt, t.length > 1 || this.cari ? 99 : undefined) ? 'jalan' : 'diam'; if (n === this.tokoh.Mbah && !diBukaan(n) && resolveCircle(n, 0.25) && Math.hypot(n.ke.x - n.x, n.ke.z - n.z) < 0.4) n.ke = undefined; want = n.yaw; // tujuannya menempel benda: sudah cukup dekat
        } else { // di dalam adegan dan kegiatan juga lewat bukaannya
          pose = n.lari ? 'lari' : 'jalan'; if (!n.lewat || Math.hypot(n.lewat.ke.x - n.ke.x, n.lewat.ke.z - n.ke.z) > 0.3) n.lewat = { ke: n.ke, titik: n.mundur ? [] : this.celah(n, n.ke) };
          const t = n.lewat.titik; while (t.length > 1 && Math.hypot(t[0].x - n.x, t[0].z - n.z) < Math.max(0.08, v * dt)) t.shift(); const q = t.length > 1 ? t[0] : n.ke, ax = q.x - n.x, az = q.z - n.z, al = Math.hypot(ax, az) || 1, k = Math.min(al, v * dt); n.x += (ax / al) * k; n.z += (az / al) * k; if (!n.mundur) want = n.yaw = Math.atan2(ax, az);
        }
      }
      if (n.jalan) { if (this.melangkah(n, dt, d)) pose = 'jalan'; want = n.yaw; if (n.pergi) { n.c.root.visible = false; continue; } }
      if (n.path) {
        const q = n.path[n.i], ex = q.x - n.x, ez = q.z - n.z, l = Math.hypot(ex, ez);
        if (l < 0.3 + Math.abs(n.geser?.o ?? 0)) { n.i = (n.i + 1) % n.path.length; n.wait = 1 + Math.random() * 3; }
        n.wait -= dt;
        if (n.wait > 0 || this.dihadang(n, d < 1.3 && (dx * ex + dz * ez) / (l * (d || 1)) > -0.2, d, dt) || n.c.sedangJatuh || this.sapaan.punya(n)) pose = 'diam'; else { if (!this.melaju(n, q, 1.4, dt, 99)) pose = 'diam'; want = n.yaw; }
      }
      if (n.gerak) pose = n.gerak.pose;
      if (d < 3.2 && pose !== 'jalan' && !n.patuh && !n.duduk && !n.tekun) want = Math.atan2(dx, dz);
      if (n.tempel) { // di motor atau di pintu angkot: letaknya mengikuti kendaraannya
        const { g, di, yaw, dudukan } = n.tempel, r = n.c.root; g.updateWorldMatrix(true, false); r.position.copy(di).applyMatrix4(g.matrixWorld); r.rotation.y = g.rotation.y + yaw; n.x = r.position.x; n.z = r.position.z; r.visible = r.position.distanceTo(this.camera.position) < 60;
        if (dudukan) dudukan.tengok += (((!n.patuh && d < 6 ? Math.max(-1, Math.min(1, wrap(Math.atan2(dx, dz) - r.rotation.y))) : 0)) - dudukan.tengok) * Math.min(1, dt * 4); n.c.detail(d); if (r.visible) n.c.update(dt, dudukan ? 'duduk' : 'diam', 0); continue;
      }
      const r = n.c.root, b = n.bukaan; const putar = wrap(want - r.rotation.y) * Math.min(1, dt * 7), cepat = (this.sutradara.aktif ? PUTAR_ADEGAN : 99) * dt; r.rotation.y += Math.max(-cepat, Math.min(cepat, putar));
      const y = walkHeight(n.x, n.z) + (n.duduk ? n.duduk - n.c.pangku : 0), naik = y - r.position.y, halus = r.visible && !n.duduk && !this.sutradara.aktif && Math.abs(naik) < 0.4 && Math.hypot(n.x - r.position.x, n.z - r.position.z) < 0.3; // undakan ditapaki, tidak dilompati
      r.position.set(n.x, halus ? r.position.y + naik * (1 - Math.exp(-dt * 13)) : y, n.z); if (b) { const a = AMBANG[b.i], q = dalamPintu(b.i), k = 1 - ((b.t += dt) * LAJU_PINTU) / Math.hypot(q.x - a.x, q.z - a.z); this.tipis(n, (1 - Math.max(0, k)) * Math.hypot(q.x - a.x, q.z - a.z)); if (k <= 0) n.bukaan = undefined; else { r.position.x += (q.x - a.x) * k; r.position.z += (q.z - a.z) * k; } }
      r.visible = Math.hypot(n.x - this.camera.position.x, n.z - this.camera.position.z) < 60 && !this.takDigambar.has(n); n.c.detail(d); if (r.visible) n.duduk && !n.ke ? n.c.santai(dt, n.duduk - n.c.pangku) : n.c.update(dt, pose, n.gerak?.laju ?? n.laju ?? 1.4);
      const tuju = this.player.tujuanNaik; if (tuju && !this.sutradara.aktif) { // berjalan ke sepedanya: orang di jalurnya minggir, Farel tidak didorong mundur
        const ex = tuju.x - p.x, ez = tuju.z - p.z, l = Math.hypot(ex, ez); if (d < 0.95 || Math.hypot(n.x - tuju.x, n.z - tuju.z) < 0.62) this.penabrak.beriJalan(n, tuju);
        if (d < 0.5 && l > 0.05 && -(dx * ex + dz * ez) / (l * (d || 1)) > 0.2) this.player.dihalangi = true;
      } else if (this.player.aksi) { /* badannya sedang diatur gerakan naik, turun, atau jatuh */ }
      else if (d < 0.5 && d > 0.01 && !this.sutradara.aktif && !(this.giat && !this.giat.k.bebas)) { this.reaksi.senggol(n); p.x += (dx / d) * (0.5 - d); p.z += (dz / d) * (0.5 - d); }
    }
  }

  private kamBola = 0;
  /** Rasa kencang saat mengejar, 0 sampai 1. */ private kencang = 0;
  private kameraMain = new KameraMain();
  private moveCamera(dt: number) {
    const p = this.player.pos, { input } = this, c = this.camera;
    if (this.sutradara.kamera(dt)) { this.lihat.copy(this.sutradara.lihat); this.sorot = null; this.dekat = 0; return; }
    if (this.giat?.k.kamera?.(c, this.lihat, dt)) { c.lookAt(this.lihat); this.sorot = null; this.dekat = 0; c.fov = this.giat.k.fov ?? c.fov + (50 - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix(); return; }
    if (!this.hud.started) { // pemandangan judul
      const a = this.t * 0.03; c.position.set(-52 + Math.sin(a) * 6, 15, 36 + Math.cos(a) * 4); c.lookAt(-6, 2, -18); return;
    }
    if (input.held('putarKiri')) input.yaw += dt * 2; if (input.held('putarKanan')) input.yaw -= dt * 2; input.ikuti(dt, this.player.yaw + Math.PI);
    const dalam = this.ruang.aktif, pitch = dalam ? Math.max(DI_DALAM.pitch, input.pitch) : Math.min(1.25, input.pitch + this.kamBola * 0.1 - this.kencang * 0.07); this.kencang += ((this.giat?.k.ngebut ?? 0) - this.kencang) * Math.min(1, dt * 2.2);
    this.kamBola += ((this.ball.dikuasai ? 1 : 0) - this.kamBola) * Math.min(1, dt * 2.5); // sedikit lebih tinggi dan jauh, supaya bola di depan kaki terlihat
    const want = dalam ? Math.min(DI_DALAM.jarak, input.dist) : input.dist + (this.player.riding ? 1.4 : 0) + this.kamBola * 1.1 + this.kencang * 0.7, cy = Math.cos(pitch), sy = Math.sin(pitch);
    const yaw = dalam ? input.yaw : this.kameraMain.hindari(p, input.yaw, pitch, want, this.player.speed, dt), dx = Math.sin(yaw) * cy, dz = Math.cos(yaw) * cy, ty = p.y + 1.15;
    let d = want;
    // di dalam ruangan, sisi yang menghalangi disembunyikan (world/ruang.ts), jadi kameranya tidak perlu mendekat
    if (!dalam) for (let q = 0.5; q <= want; q += 0.2) if (pointBlocked(p.x + dx * q, ty + sy * q, p.z + dz * q, 0.25, !this.kameraMain.buntu)) { d = Math.max(0.9, q - 0.3); break; }
    this.camDist = d < this.camDist ? d : this.camDist + (d - this.camDist) * Math.min(1, dt * 5);
    const x = p.x + dx * this.camDist, z = p.z + dz * this.camDist; let y = Math.max(ty + sy * this.camDist, Math.max(walkHeight(x, z), -0.1) + 0.3);
    c.position.set(x, y, z); this.lihat.set(p.x, ty, p.z); this.kameraDialog(dt); c.lookAt(this.lihat);
    const fov = 52 + (this.player.riding ? Math.min(8, this.player.speed * 0.7) : 0) + this.kencang * 8; c.fov += (fov - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix();
  }
}
