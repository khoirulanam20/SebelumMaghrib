import type * as THREE from 'three';
import type { Look } from '../actors/character';
import type { Player } from '../actors/player';
import { rupaGiliran } from '../actors/wargaGiliran';
import { KLIP, type NamaKlip } from '../actors/gerak';
import { WARGA, type WargaName } from '../actors/warga';
import { walkHeight, HOUSES, diTapak, type P2 } from '../world/layout';
import { colliders } from '../world/collision';
import type { NamaJajan } from '../world/gerobak';
import { AlatWarga, paraPara, tumpukanBambu } from './alatWarga';
import type { Npc } from './game';
import { GILIRAN, PARA, TUMPUKAN, sesiKini, type DataGiliran, type Sesi } from './giliranWarga';
import { cuaca } from '../core/cuaca';
import { PINTU_PAGI, berteduh, mengipas, pintuPagi } from './imersiAturan';
import { giliran } from './kabar';
import { Pemeran, type Titik } from './pemeran';
import { diJalanRaya, type Perjalanan } from './pindah';
import { BATAS_LUAR, PALING_BANYAK, PENJAGA_TEMPAT, bertugas, jatah, peranHari, type DataPenjaga } from './penjagaTempat';
import { SapuWarga } from './sapuWarga';
import type { GameState } from './state';
import { TETANGGA, ambang, depan, perhentian, type DataWarga, type Tujuan } from './tetanggaTempat';
import type { Tempat } from './tokoh';
import { orangDari, watakDari, type Watak } from './warga';
import { TINGKAH, bisaDuduk, gayaObrol } from './watak';

// Warga biasa: rumahnya, tujuannya hari ini, dan pertemuannya dengan orang lain.
export interface DuniaTetangga {
  s: GameState; tambah(look: Look, di: P2, yaw: number, sapa: 'ibu' | 'bapak' | 'anak', kunci?: string): Npc; /** Badannya dilepas dari dunia, sesudah orangnya masuk rumah. */ lepas(n: Npc): void;
  farel: Player; /** Sedang marah ke Farel. */ marah(kunci: string): boolean;
  /** Berjalan ke `ke` lewat jalan kampung. null = ke `rumah`, lalu masuk. */ berangkat(n: Npc, ke: Tempat | null, rumah: P2, laju: number): void;
  berhenti(n: Npc): void; /** Sedang diajak bicara, dipakai kegiatan, atau dipegang adegan. */ sibuk(n: Npc): boolean; terlihat(p: P2): boolean;
  /** Pintu rumah ke-`i` di HOUSES dibuka sebentar. */ pintu(i: number): void; /** Pintunya sudah terbuka dan tidak ada yang menghalangi: boleh keluar. */ siapPintu(i: number): boolean; lampu(i: number, nyala: boolean): void; warungBuka(): boolean;
  /** Penjualnya sedang melayani di gerobaknya. */ jualan(n: NamaJajan): boolean; /** Yang hari ini dipakai pekerjaan kecil: tidak ikut bergiliran. Himpunannya sama sepanjang hari. */ libur(): ReadonlySet<string>; /** Baru saja dipakai misi atau pekerjaan: pulang dulu. */ dipakai(kunci: string): boolean;
}
/** rumah → buka → keluar → pilih → jalan → di → pilih ... → jalan → masuk → rumah. Mengobrol bisa terjadi di tengah jalan atau di tujuan. */
type Tahap = 'rumah' | 'buka' | 'keluar' | 'pilih' | 'jalan' | 'di' | 'masuk' | 'obrol';
interface Warga {
  i: number; kunci: string; watak: Watak; /** Penjaga tempat: badannya ada selama ia bertugas. */ jaga: DataPenjaga | null; /** Keluar rumah menurut gilirannya; badannya juga hanya ada selama di luar. */ gilir: DataGiliran | null; sesi: Sesi | null; alat: AlatWarga | null; /** Sisa waktu menoleh, dan jeda sebelum menegur Farel lagi (detik). */ toleh: number; tegur: number; jeda: number; n: Npc; data: DataWarga; depan: P2; ambang: P2; /** Jam keluar dan pulangnya hari ini, sedikit berbeda tiap hari. */ hari: number; keluar: number; pulang: number; tahap: Tahap; /** Sisa waktu di tahap ini (detik). */ t: number; urut: number;
  /** Yang dituju atau sedang didatangi; null = rumahnya. */ kini: Tujuan | null; /** Titik yang masih harus dilewati, terakhir tujuannya. */ henti: P2[]; /** Ujung rute yang sedang ditempuh. */ ujung: P2 | null;
  lawan: Warga | null; /** Rute yang ditunda selama mengobrol, dan tempatnya berhenti. */ simpan: Perjalanan | null; sx: number; sz: number; dipakai: boolean; ketuk: boolean; /** Membereskan alatnya dulu sebelum pindah. */ beres: boolean;
  /** Diminta Farel datang ke sini; mengalahkan kebiasaannya sampai dilepas. */ paksa?: Tujuan | null;
  m: Pemeran; kt: number; k: number; /** Lama gerakannya masih memudar. */ pudar: number; wajahnya: boolean; sapu: SapuWarga; titik: (q: Titik, ke: THREE.Vector3) => THREE.Vector3;
}
const LAJU_PINTU = 1.1, BICARA: NamaKlip[] = ['bicaraA', 'bicaraC', 'bicaraB', 'bicaraA', 'bicaraC'], /** Pasangan yang sama tidak mengobrol lagi selama ini (detik). */ JEDA_OBROL = 180, /** Rute lebih panjang dari ini dianggap gagal (m). */ JAUH = 260;
const kuadrat = (a: P2, b: P2) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2, arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z);
/** Rumah tokoh cerita selalu ada orangnya. */
const RUMAH_CERITA = [0, 12, 13, 15, 29, 30], RUMAH_KOSONG = 21, BANYAK = TETANGGA.length + PENJAGA_TEMPAT.length + GILIRAN.length;

export class Tetangga {
  private w: Warga[]; private T = 0; /** Yang boleh di luar sekarang, dan setengah jam lagi. */ private boleh = new Set<string>(); private nantinya = new Set<string>(); private jatahT = 0; private mulai = 0; private lampuT = 0;
  /** Kapan pasangan i dan j boleh mengobrol lagi. */ private lagi = new Float32Array(BANYAK ** 2);
  /** Lampu tiap rumah: -1 belum diatur, 0 padam, 1 menyala. Lalu jam nyala, padam, dan bangunnya. */ private nyala = new Int8Array(HOUSES.length).fill(-1); private jamLampu: Float32Array[];
  constructor(private d: DuniaTetangga) {
    this.w = TETANGGA.map((data, i) => this.buat(data, i));
    this.jamLampu = HOUSES.map((_, i) => { const cerita = RUMAH_CERITA.includes(i), a = giliran(`lampu ${i}`), b = giliran(`padam ${i}`), warga = TETANGGA.some((q) => q.rumah === i), kosong = i === RUMAH_KOSONG, larut = PENJAGA_TEMPAT.some((q) => q.rumah === i && q.pulang > 20); return Float32Array.of(kosong ? 99 : warga ? 17.55 + a * 0.4 : 17.6 + a * (cerita ? 0.4 : 0.9), i === 0 ? 22.5 : larut ? 22 + b * 0.5 : 21.5 + b, kosong ? 99 : 4.4 + a * 0.8); });
    this.langsung();
  }
  private buat(data: DataWarga, i: number): Warga {
    const { d } = this, kunci = data.kunci ?? `Warga ${i}`, watak = watakDari(kunci)!, n = d.tambah(rupaGiliran(data.nama) ?? WARGA[data.nama as WargaName], ambang(data.rumah), HOUSES[data.rumah].rot, data.sapa, data.kunci);
    const w: Warga = { i, kunci, watak, jaga: PENJAGA_TEMPAT.find((q) => q === data) ?? null, gilir: GILIRAN.find((q) => q === data) ?? null, sesi: null, alat: null, toleh: 0, tegur: 0, jeda: 0, n, data, depan: depan(data.rumah), ambang: ambang(data.rumah), hari: -1, keluar: 0, pulang: 0, tahap: 'rumah', t: 0, urut: 0, kini: null, henti: [], ujung: null, lawan: null, simpan: null, sx: 0, sz: 0, dipakai: false, ketuk: false, beres: false, m: new Pemeran(data.nama, n.c, n), kt: 0, k: i, pudar: 0, wajahnya: false, sapu: new SapuWarga(), titik: (q, ke) => (q === 'Farel' ? d.farel.char : (w.lawan ?? w).n.c).kepala(ke) };
    n.c.sikap = TINGKAH[watak]; if (w.gilir?.alat) w.alat = new AlatWarga(w.gilir.alat); return w;
  }
  /** Anak yang sedang main bola: jadwalnya tetap di sini, badannya digerakkan bolaWarga.ts. */ readonly bermain = new Set<Npc>();
  private milik(nama: string) { return this.w.find((q) => orangDari(q.kunci)?.nama === nama); }
  /** Orang ini sedang di dalam rumahnya dan belum akan keluar. */
  diRumah(nama: string) {
    const w = this.milik(nama); if (!w) return !this.boleh.has(nama) && !this.nantinya.has(nama);
    return !w.jaga && !w.gilir && w.tahap === 'rumah' && !!w.n.pergi && !w.n.luar && !w.n.bukaan && !w.n.dipegang && this.waktuRumah(w);
  }
  /** Badan warga yang selalu ada, juga selagi di dalam rumahnya. */
  badanTetap(nama: string) { const w = this.milik(nama); return w && !w.jaga && !w.gilir ? w.n : undefined; }
  /** Sudah sampai di lapangan menurut jadwalnya, dan tidak sedang dipakai yang lain. */
  diLapangan(n: Npc) { const w = this.w.find((q) => q.n === n); return !!w && w.tahap === 'di' && !!w.kini?.nama.endsWith('lapangan') && !this.d.sibuk(n); }
  orang(nama: DataWarga['nama']) { return this.w.find((w) => w.data.nama === nama)!.n; }
  /** Orangnya kalau ia sedang berkeliling menurut gilirannya, belum pulang, dan tidak sedang dipakai. */
  berkeliling(kunci: string) { const w = this.w.find((q) => q.gilir?.kunci === kunci); return w && !w.n.pergi && w.kini && (w.tahap === 'jalan' || w.tahap === 'di') && !this.d.sibuk(w.n) ? w.n : null; }
  /** Badan warga bergiliran yang sedang di luar rumahnya, juga selagi ia menunggu sesuatu. */ sedangKeluar(kunci: string) { const w = this.w.find((q) => q.gilir?.kunci === kunci); return w && !w.n.pergi && w.kini && (w.tahap === 'jalan' || w.tahap === 'di') ? w.n : null; }
  /** Giliran jalannya mulai sebelum `jam`. */
  akanKeluar(kunci: string, jam: number) { const { day, hour } = this.d.s, a = this.d.libur(); for (let j = hour; j <= jam; j += 0.1) if (sesiKini(day, j, kunci, a)) return true; return false; }
  /** Anak yang paling dekat dan sedang tidak apa-apa. */
  anakDekat(p: P2, r: number): Npc | null { let n: Npc | null = null, l = r * r; for (const w of this.w) { const q = kuadrat(w.n, p); if (q < l && !w.paksa && w.data.sapa === 'anak' && this.bebas(w) && !this.d.sibuk(w.n) && !diJalanRaya(w.n).di) { l = q; n = w.n; } } return n; }
  /** Warga paling dekat yang bisa ditawari sesuatu: sedang berdiri santai, tangannya kosong, dan tidak dipakai yang lain. */
  dekat(p: P2, r: number): { n: Npc; kunci: string } | null { let a: { n: Npc; kunci: string } | null = null, l = r * r; for (const w of this.w) { const q = kuadrat(w.n, p); if (q < l && !w.paksa && !w.alat && !w.n.duduk && !w.n.tempel && this.bebas(w) && !this.d.sibuk(w.n) && !diJalanRaya(w.n).di) { l = q; a = { n: w.n, kunci: w.kunci }; } } return a; }
  namaAnak(n: Npc) { return this.w.find((w) => w.n === n)!.kunci; }
  /** Datang ke `q` dan tinggal di sana, atau kembali ke kebiasaannya kalau null. */
  suruh(n: Npc, q: Tujuan | null) { const w = this.w.find((o) => o.n === n); if (!w) return; if (!q && !w.paksa) return; w.paksa = q; if (n.pergi) return; this.d.berhenti(n); n.ke = undefined; n.duduk = undefined; w.lawan = null; w.simpan = null; w.ujung = null; w.henti = []; if (q) w.kini = null; w.tahap = 'pilih'; w.t = 0.2; }
  disuruh(n: Npc) { return this.w.some((w) => w.n === n && !!w.paksa); }
  sudahDuduk(n: Npc) { return this.w.some((w) => w.n === n && !!w.paksa && w.tahap === 'di' && w.kini === w.paksa); }
  private acak(w: Warga, apa = '') { return giliran(`${this.d.s.day}.${w.data.nama}.${w.urut}${apa}`); }
  private waktuRumah(w: Warga) { const j = this.d.s.hour; if (w.paksa && j < 17.3) return false; if (w.gilir) { const q = this.boleh.has(w.kunci) ? sesiKini(this.d.s.day, j, w.kunci, this.d.libur()) : null; if (q) w.sesi = q; return !q; } if (w.jaga) return !this.boleh.has(w.kunci) || !bertugas(w.jaga, j); if (w.hari !== this.d.s.day) { w.hari = this.d.s.day; const u = giliran(`${w.hari}.${w.data.nama}.jam`); w.keluar = w.data.keluar + u * 0.3; w.pulang = w.data.pulang - u * 0.15 - TINGKAH[w.watak].cepat; } return j < w.keluar || j >= w.pulang || !this.boleh.has(w.data.nama) || !this.nantinya.has(w.data.nama); }
  private bisa(q: Tujuan) { const j = this.d.s.hour; return (!q.jam || (j >= q.jam[0] && j < q.jam[1])) && (!q.warung || this.d.warungBuka()) && (!q.hari || q.hari(this.d.s.day)) && (!q.jajan || this.d.jualan(q.jajan)); }
  /** Tujuan berikutnya. Tetap untuk hari dan urutan yang sama, dan tidak dua kali berturut-turut kecuali tempat mainnya. */
  private pilih(w: Warga): Tujuan | null {
    w.urut++; if (w.paksa) return w.paksa; if (w.gilir) return this.berikut(w); const ada = w.data.tujuan.filter((q) => this.bisa(q)), kerja = ada.filter((q) => q.kerja && q !== w.kini), pasti = ada.find((q) => q.pasti); if (kerja.length) { let u = this.acak(w) * kerja.reduce((a, q) => a + (q.bobot ?? 1), 0); return kerja.find((q) => (u -= q.bobot ?? 1) <= 0) ?? kerja[0]; } if (pasti) return pasti;
    let boleh = ada.filter((q) => q !== w.kini || (q.bobot ?? 1) > 1); if (!boleh.length) boleh = ada; if (w.watak === 'pendiam') { const sepi = boleh.filter((q) => this.w.filter((l) => l !== w && !l.n.pergi && kuadrat(l.n, q.di) < 9).length < 2); if (sepi.length) boleh = sepi; } let u = this.acak(w) * boleh.reduce((a, q) => a + (q.bobot ?? 1), 0);
    return boleh.find((q) => (u -= q.bobot ?? 1) <= 0) ?? boleh[0] ?? null;
  }
  /** Yang bergiliran mengerjakan tujuannya berurutan, lalu mengulang dari awal. */
  private berikut(w: Warga): Tujuan | null { const q = w.sesi?.tujuan ?? w.data.tujuan, i = w.kini ? q.indexOf(w.kini) + 1 : 0; for (let k = 0; k < q.length; k++) { const t = q[(i + k) % q.length]; if (this.bisa(t)) return t; } return null; }
  private lama(w: Warga) { if (w.kini?.tahan) return w.kini.tahan * (0.85 + this.acak(w, 'lama') * 0.3); const u = this.acak(w, 'lama'); if (w.kini?.nama.endsWith('lapangan')) return 80 + u * 80; if (w.kini?.kerja) return w.kini.di.duduk || w.kini.klip[0] === 'dudukTanah' ? 45 + u * 60 : 16 + u * 26; return (w.kini?.bobot ?? 1) > 1 ? 35 + u * 25 : 22 + u * 36; }

  /** Semua langsung di tempatnya menurut jam: sesudah memuat, bangun tidur, atau layar gelap. */
  langsung() {
    this.hitungJatah(); for (const w of [...this.w]) if ((w.jaga || w.gilir) && this.waktuRumah(w) && !w.n.dipegang) this.lepas(w); this.datangkan(true);
    for (const w of this.w) {
      const { n } = w; w.paksa = null; w.lawan = null; w.simpan = null; w.ujung = null; w.henti = []; if (n.dipegang || n.patuh) { w.dipakai = true; continue; } // sedang dipakai kegiatan
      this.d.berhenti(n); Object.assign(n, { ke: undefined, laju: undefined, geser: undefined, pose: 'diam' }); this.diam(w); w.kini = null; w.dipakai = false; w.urut = Math.floor(this.d.s.hour * 2);
      const rumah = this.waktuRumah(w); if (w.sesi && !rumah) { const a = w.sesi, u = Math.floor(((this.d.s.hour - a.a) / (a.b - a.a)) * a.tujuan.length); w.kini = u > 0 ? a.tujuan[u - 1] : null; } const q = rumah ? null : this.pilih(w), p = q?.di ?? w.ambang; n.x = p.x; n.z = p.z; n.duduk = q?.di.duduk; n.yaw = q ? q.di.yaw : HOUSES[w.data.rumah].rot; n.c.root.rotation.y = n.yaw; n.pergi = !q; n.luar = !!q; n.bukaan = undefined;
      w.kini = q; w.n.tekun = !!q?.pakai; w.alat?.simpan(); w.alat?.bawaBambu(q?.pakai === 'ambil', true); w.tahap = q ? 'di' : 'rumah'; w.t = q ? 5 + this.acak(w, 'awal') * 45 : 0;
    }
    this.nyala.fill(-1); this.lampuT = 0; this.aturLampu();
  }
  private hitungJatah() { const { day, hour } = this.d.s; const libur = this.d.libur(); this.boleh = jatah(day, hour, libur, this.d.dipakai); this.nantinya = jatah(day, hour + 0.5, libur, this.d.dipakai); this.jatahT = 1; }
  /** Yang sedang di luar rumah atau di ambang pintunya. */ private get diLuar() { let n = 0; for (const w of this.w) if (!w.n.pergi || w.tahap === 'buka') n++; return n; }
  /** Badan penjaga dibuat saat gilirannya, di balik pintu rumahnya. Satu orang tiap kali, supaya tidak tersendat. */
  private datangkan(semua = false) {
    for (const [k, q] of PENJAGA_TEMPAT.entries()) if (this.boleh.has(q.kunci) && !this.w.some((w) => w.jaga === q)) { const w = this.buat(q, TETANGGA.length + k); w.n.pergi = true; this.w.push(w); if (!semua) return; }
    for (const [k, q] of GILIRAN.entries()) if (this.boleh.has(q.kunci) && !this.w.some((w) => w.gilir === q)) { const w = this.buat(q, TETANGGA.length + PENJAGA_TEMPAT.length + k); w.n.pergi = true; this.w.push(w); if (!semua) return; }
  }
  /** Titik itu di teras rumahnya sendiri: tidak perlu turun ke halaman dulu. */
  private diTeras(w: Warga, q: P2) {
    const h = HOUSES[w.data.rumah], o = diTapak(h, 0, 0), a = diTapak(h, 1, 0), b = diTapak(h, 0, 1), x = q.x - o.x, z = q.z - o.z, u = x * (a.x - o.x) + z * (a.z - o.z), v = x * (b.x - o.x) + z * (b.z - o.z); return !!w.gilir && v > 1.5 && v < 3.15 && Math.abs(u) < h.w / 2;
  }
  private lepas(w: Warga) { this.diam(w); w.n.c.usaiEkspresi(); w.sapu.buang(); w.alat?.buang(); this.w = this.w.filter((q) => q !== w); this.d.lepas(w.n); }
  /** Orangnya akan dimainkan misi atau pekerjaan kecil: badannya yang di sini dilepas, selama tidak terlihat. */
  singkirkan(kunci: string) { const w = this.w.find((q) => q.gilir?.kunci === kunci); if (w && !w.n.dipegang && !w.n.patuh && !this.d.terlihat(w.n)) { this.d.berhenti(w.n); this.lepas(w); } }
  /** Sudah ada yang menjaga di tempat itu. */
  dijaga(tempat: string) { return this.w.some((w) => w.jaga?.tempat === tempat && !w.n.pergi && w.tahap !== 'keluar' && kuadrat(w.n, w.jaga.tujuan[0].di) < 64); }
  /** Disuruh pindah dari tempatnya sekarang: habis diganggu Farel. */
  usir(n: Npc) { const w = this.w.find((q) => q.n === n); if (w && w.tahap === 'di') { w.tahap = 'pilih'; w.t = 0; } }
  /** Pintunya sedang dipakai orang serumah. */
  private berebut(w: Warga) { return this.w.some((q) => q !== w && q.data.rumah === w.data.rumah && (q.tahap === 'buka' || q.tahap === 'keluar' || q.tahap === 'masuk')); }
  /** Lampu rumah warga menyala kalau orangnya sudah pulang; rumah lain menurut jamnya sendiri. */
  private aturLampu() {
    const j = this.d.s.hour;
    for (let i = 0; i < this.nyala.length; i++) {
      const [a, b, c] = this.jamLampu[i]; let y = (j >= a && j < b) || (j >= c && j < 5.6); if (y) for (const w of this.w) if (w.data.rumah === i && !w.n.pergi && !w.jaga && !w.gilir) y = false; // keluarga penjaga menunggu di rumah
      if (this.nyala[i] !== +y) { this.nyala[i] = +y; this.d.lampu(i, y); }
    }
  }

  /** Tumpukan bambu Pak Rohmat dan para-para jemuran Bu Endang: selalu ada, tetapi hanya digambar dari dekat. */
  private perabot: THREE.Object3D[] = [];
  private aturPerabot() {
    if (!this.perabot.length) { const dunia = this.w[0].n.c.root.parent!; for (const [m, q] of [[tumpukanBambu(), TUMPUKAN.ambil], [tumpukanBambu(), TUMPUKAN.taruh], [paraPara(), PARA]] as const) { m.position.set(q.x, walkHeight(q.x, q.z), q.z); m.rotation.y = q.yaw; m.castShadow = m.receiveShadow = true; dunia.add(m); this.perabot.push(m); } colliders.push({ x: PARA.x, z: PARA.z, hw: 0.32, hd: 0.21, rot: PARA.yaw, h: walkHeight(PARA.x, PARA.z) + 0.45, y0: 0 }); }
    const f = this.d.farel.pos; for (const m of this.perabot) m.visible = kuadrat(m.position, f) < 3600;
  }

  /** Pagi-pagi pintu rumah dibiarkan terbuka sebentar: hanya rumah yang dekat dan paling banyak dua, supaya gambarnya tidak bertambah berat. Rumah tokoh cerita pintunya diatur ceritanya sendiri. */
  private aturPintuPagi() {
    const f = this.d.farel.pos, j = this.d.s.hour; if (j < 6 || j > 9) return; let n = 0;
    for (let i = 1; i < HOUSES.length && n < PINTU_PAGI.banyak; i++) { const h = HOUSES[i]; if (RUMAH_CERITA.includes(i) || i === RUMAH_KOSONG || Math.hypot(h.x - f.x, h.z - f.z) > PINTU_PAGI.jauh || !pintuPagi(j, giliran(`pintu ${i}`))) continue; this.d.pintu(i); n++; }
  }

  update(dt: number) {
    this.T += dt; if ((this.lampuT -= dt) <= 0) { this.lampuT = 0.5; this.aturLampu(); this.aturPerabot(); this.aturPintuPagi(); }
    if ((this.jatahT -= dt) <= 0) { this.hitungJatah(); this.datangkan(); for (const w of this.w) if ((w.jaga || w.gilir) && w.tahap === 'rumah' && w.n.pergi && !w.n.luar && !w.n.bukaan && this.waktuRumah(w)) { this.lepas(w); break; } }
    let rute = true; this.mulai = (this.mulai + 1) % this.w.length; // giliran mencari rute bergantian, paling banyak satu tiap frame
    for (let a = 0; a < this.w.length; a++) if (this.langkah(this.w[(this.mulai + a) % this.w.length], dt, rute)) rute = false;
    this.bertemu();
  }
  /** Satu langkah hidupnya. Mengembalikan true kalau ia baru saja mencari rute. */
  private langkah(w: Warga, dt: number, rute: boolean): boolean {
    const { n } = w, { d } = this;
    if (d.sibuk(n)) { if (n.dipegang || n.patuh) { d.berhenti(n); w.dipakai = true; } return false; }
    if (w.dipakai) { w.dipakai = false; n.ke = undefined; n.laju = undefined; w.lawan = null; w.simpan = null; w.kini = null; w.tahap = 'pilih'; w.t = 1 + w.i * 0.6; }
    if (n.pergi && w.tahap !== 'rumah' && w.tahap !== 'buka') { w.tahap = 'rumah'; w.lawan = null; w.simpan = null; } // sudah masuk tanpa terlihat
    if (w.paksa && n.pergi) w.paksa = null;
    if (!n.pergi && w.tahap === 'rumah') { w.tahap = 'pilih'; w.t = 0; }
    w.t -= dt; const pulang = this.waktuRumah(w) || (!w.jaga && berteduh(cuaca.hujan, Math.hypot(n.x - cuaca.x, n.z - cuaca.z))); // hujan: yang di luar pulang berteduh, yang di rumah menunggu reda
    switch (w.tahap) {
      case 'rumah': if (!pulang && !this.berebut(w) && this.diLuar < (w.jaga && peranHari(d.s.day, w.kunci) === 'jaga' ? PALING_BANYAK : BATAS_LUAR)) { d.pintu(w.data.rumah); w.tahap = 'buka'; w.t = 0.7; } return false;
      case 'buka':
        if (pulang) { w.tahap = 'rumah'; return false; } if (w.t > 0 || !d.siapPintu(w.data.rumah)) return false; Object.assign(n, { x: w.ambang.x, z: w.ambang.z, yaw: HOUSES[w.data.rumah].rot, pergi: false, geser: undefined, ke: { x: w.depan.x, z: w.depan.z }, laju: LAJU_PINTU }); n.c.root.rotation.y = n.yaw; w.tahap = 'keluar'; w.t = 9; if (w.gilir) { w.kini = null; const q = this.pilih(w); if (q && this.diTeras(w, q.di)) { w.kini = q; n.ke = { x: q.di.x, z: q.di.z }; } } return false;
      case 'keluar': if (n.ke && w.t > 0) return false; n.ke = undefined; n.laju = undefined; if (w.kini && kuadrat(n, w.kini.di) < 0.3) { n.yaw = w.kini.di.yaw; n.duduk = w.kini.di.duduk; this.tiba(w, w.kini); return false; } w.kini = null; w.tahap = 'pilih'; w.t = 0.2; return false;
      case 'pilih': {
        if (w.t > 0 || !rute) return false; const dari = w.kini, ke = pulang ? null : this.pilih(w); if (!pulang && !ke) { w.t = 5; return false; }
        if (!ke && this.diTeras(w, n)) { if (this.berebut(w)) { w.t = 0.5; return false; } d.pintu(w.data.rumah); w.n.tekun = false; w.kini = null; n.duduk = undefined; n.ke = { x: w.ambang.x, z: w.ambang.z }; n.laju = LAJU_PINTU; w.tahap = 'masuk'; w.t = 9; return false; }
        if (ke && kuadrat(n, ke.di) < 0.3) { n.yaw = ke.di.yaw; n.duduk = ke.di.duduk; this.tiba(w, ke); return false; }
        w.kini = ke; w.ketuk = false; w.henti = []; if (dari?.lewat) w.henti.push(dari.lewat); if (ke?.lewat) w.henti.push(ke.lewat); w.henti.push(ke ? ke.di : w.depan); return this.lanjut(w);
      }
      case 'jalan': {
        if (pulang && w.kini && !diJalanRaya(n).di) { d.berhenti(n); w.kini = null; w.tahap = 'pilih'; w.t = 0; return false; } // sudah waktunya pulang
        if (!w.kini && w.henti.length === 1) {
          const l = kuadrat(n, w.depan); if (l < 6.25 && !w.ketuk) { w.ketuk = true; d.pintu(w.data.rumah); }
          if (l < 0.25 && this.berebut(w)) { d.berhenti(n); return false; }
          if (l < 0.25) { d.berhenti(n); d.pintu(w.data.rumah); n.ke = { x: w.ambang.x, z: w.ambang.z }; n.laju = LAJU_PINTU; w.tahap = 'masuk'; w.t = 7; return false; }
        }
        if (n.jalan) return false; if (!w.ujung || kuadrat(n, w.ujung) > 0.4) { w.tahap = 'pilih'; w.t = 1; return false; } // rutenya terputus
        if (w.ujung === w.henti[0]) w.henti.shift(); if (!w.henti.length) { if (w.kini) this.tiba(w, w.kini); else { w.tahap = 'pilih'; w.t = 0; } return false; }
        return rute && this.lanjut(w);
      }
      case 'masuk':
        if (kuadrat(n, w.ambang) > 0.06 && (w.t > 0 || d.terlihat(n))) { n.ke ??= { x: w.ambang.x, z: w.ambang.z }; n.laju = LAJU_PINTU; return false; } n.ke = undefined; n.laju = undefined; n.pergi = true; w.kini = null; w.tahap = 'rumah'; return false;
      case 'di':
        if (w.kini?.sapu) n.yaw = w.kini.di.yaw + Math.sin(this.T * 0.23) * 0.7;
        if (w.alat && w.kini?.pakai) { if (w.kini.pakai !== true) w.alat.bawaBambu(w.kini.pakai === 'ambil'); if (w.beres) { if (w.alat.belumBeres && d.terlihat(n)) return false; w.beres = false; w.tahap = 'pilih'; w.t = 0; return false; } }
        if (!pulang && w.kini && this.bisa(w.kini) && (w.t > 0 || (w.kini.pasti && !w.kini.kerja)) && (w.kini.pasti || !this.adaPasti(w))) return false; if (w.alat && w.kini?.pakai) { w.beres = true; return false; } w.tahap = 'pilih'; w.t = 0; return false;
      case 'obrol': {
        const l = w.lawan; if (w.t > 0 && l && l.lawan === w && !l.n.pergi) return false; w.lawan = null;
        if (w.simpan && Math.hypot(n.x - w.sx, n.z - w.sz) < 0.35) { n.jalan = w.simpan; n.laju = w.simpan.laju; w.tahap = 'jalan'; } else if (!w.simpan && w.kini) { n.yaw = w.kini.di.yaw; w.tahap = 'di'; w.t = 4 + this.acak(w, 'sisa') * 10; } else { w.tahap = 'pilih'; w.t = 0.5; }
        w.simpan = null; return false;
      }
    }
  }
  private adaPasti(w: Warga) { for (const q of w.data.tujuan) if (q.pasti && this.bisa(q)) return true; return false; }
  private tiba(w: Warga, q: Tujuan) { w.kini = q; w.beres = false; w.n.tekun = !!q.pakai; w.tahap = 'di'; w.t = this.lama(w); w.kt = 0.6; w.ujung = null; w.henti = []; }
  /** Berangkat ke perhentian berikutnya. */
  private lanjut(w: Warga): true {
    const { n } = w, { d } = this; while (w.henti.length > 1 && kuadrat(n, w.henti[0]) < 0.3) w.henti.shift();
    const b = w.henti[0], q = perhentian(n, b), akhir = w.henti.length === 1 && q === b; w.ujung = q; w.tahap = 'jalan'; w.n.tekun = false;
    d.berangkat(n, akhir ? w.kini?.di ?? null : { x: q.x, z: q.z, yaw: arah(n, q) }, w.depan, TINGKAH[w.watak].laju * (w.data.sapa === 'anak' ? 1.08 : 1));
    if (n.jalan && n.jalan.rute.length > JAUH) { d.berhenti(n); w.tahap = 'pilih'; w.t = 4; } return true;
  }

  // ---------- berpapasan ----------
  private bebas(w: Warga) { return !w.n.pergi && !this.bermain.has(w.n) && !w.n.ke && (w.tahap === 'jalan' ? !!w.n.jalan : w.tahap === 'di' && !w.kini?.pakai && w.kini?.nama !== 'dongeng'); }
  /** Dua orang yang berdekatan berhenti, berhadapan, dan mengobrol sebentar. */
  private bertemu() {
    const { w, d } = this, n = w.length;
    for (let i = 0; i < n; i++) if (this.bebas(w[i])) for (let j = i + 1; j < n; j++) {
      const a = w[i], b = w[j]; if (this.lagi[a.i * BANYAK + b.i] > this.T || kuadrat(a.n, b.n) > 4 || !this.bebas(b) || d.sibuk(a.n) || d.sibuk(b.n) || diJalanRaya(a.n).di || diJalanRaya(b.n).di) continue;
      const p = TINGKAH[a.watak], r = TINGKAH[b.watak]; this.lagi[a.i * BANYAK + b.i] = this.lagi[b.i * BANYAK + a.i] = this.T + JEDA_OBROL * Math.sqrt(p.jeda * r.jeda); const lama = Math.sqrt(p.obrol * r.obrol) * (6 + giliran(`obrol ${i}.${j}.${a.urut}.${b.urut}`) * 6); this.obrol(a, b, lama, 0); this.obrol(b, a, lama, 1); break;
    }
  }
  private obrol(w: Warga, l: Warga, lama: number, kedua: number) {
    const { n } = w; w.simpan = n.jalan ?? null; n.jalan = undefined; w.sx = n.x; w.sz = n.z; w.lawan = l; w.tahap = 'obrol'; w.t = lama; w.k = kedua; w.kt = kedua ? 0.7 : 0.35; if (!n.duduk) n.yaw = arah(n, l.n);
  }

  /** Diisi obrolanLewat.ts: yang percakapannya sedang terdengar. */ dengar: { /** Kerasnya suara, atau -1. */ keras(n: Npc): number; /** Sedang gilirannya bicara; null = bukan bagian dari percakapan itu. */ giliran(n: Npc): boolean | null } | null = null;
  mengobrol(a: Npc, b: Npc) { const w = this.w.find((q) => q.n === a); return !!w && w.tahap === 'obrol' && w.lawan?.n === b && w.lawan.tahap === 'obrol' && !this.d.sibuk(a) && !this.d.sibuk(b); }
  /** Dua orang yang baru mulai mengobrol di dekat `p`. */
  pasangan(p: P2, r: number): [{ n: Npc; kunci: string }, { n: Npc; kunci: string }] | null { for (const w of this.w) { const l = w.lawan; if (w.tahap === 'obrol' && l && w.i < l.i && w.t > 1.5 && kuadrat(w.n, p) < r * r && this.d.terlihat(w.n) && this.mengobrol(w.n, l.n)) return [{ n: w.n, kunci: w.kunci }, { n: l.n, kunci: l.kunci }]; } return null; }
  /** Mereka belum berpisah sebelum kalimatnya selesai. */
  tahanObrol(a: Npc, b: Npc, lama: number) { for (const w of this.w) if (w.n === a || w.n === b) { w.t = Math.max(w.t, lama); w.kt = 0; } }

  // ---------- badan ----------
  private diam(w: Warga) { if (w.pudar > 0) { w.pudar = 0; w.m.main(null); w.n.c.usaiEkspresi(); } w.sapu.simpan(); }
  /** Sesudah semua badan digerakkan: tangan, kepala, dan wajah. */
  akhir(dt: number) {
    for (const w of this.w) {
      const { n, m } = w; if (!n.c.root.visible || n.pergi) { w.alat?.simpan(); if (w.pudar > 0 || w.sapu.dipegang) this.diam(w); continue; }
      if (this.bermain.has(n)) { if (w.pudar > 0) { w.pudar = 0; m.main(null); } continue; }
      if (!this.d.sibuk(n)) this.lirik(w, dt); const badan = w.tahap === 'di' || w.tahap === 'obrol', kerja = badan || w.tegur > 0; if (w.alat) { if (this.d.terlihat(n)) this.beralat(w, dt); else w.alat.simpan(); continue; } if (!kerja && w.pudar <= 0 && !w.sapu.dipegang) continue;
      if (this.d.sibuk(n)) { if (w.pudar > 0) { w.pudar = 0; n.c.sambungkan = true; m.main(null); n.c.usaiEkspresi(); } if (w.sapu.dipegang) { if (n.dipegang || n.patuh) w.sapu.simpan(); else w.sapu.update(dt, n, false, true); } continue; }
      if (!this.d.terlihat(n)) continue; // jauh atau di belakang kamera: cukup posisinya
      const menyapu = w.tahap === 'di' && !!w.kini?.sapu; if (menyapu || w.sapu.dipegang) w.sapu.update(dt, n, menyapu); if (menyapu) { if (w.pudar > 0) { w.pudar = 0; n.c.usaiEkspresi(); } continue; }
      if (n.c.sedangJatuh) continue; if (kerja) { w.pudar = 0.8; if (w.tegur <= 0) this.gerakkan(w, dt); } else if ((w.pudar -= dt) <= 0) { m.main(null); n.c.usaiEkspresi(); continue; }
      const g = w.lawan ? gayaObrol(w.watak, w.lawan.watak, w.k) : null; m.mood = this.d.marah(w.kunci) ? 'kesal' : g?.mood ?? TINGKAH[w.watak].mood; m.lihat = !kerja ? null : w.lawan ? 'lawan' : w.toleh > 0 || w.tegur > 0 ? 'Farel' : null; m.update(dt, w.lawan && this.dengar ? this.dengar.keras(n) : -1, w.titik, kerja, n.c.root.position, !!n.duduk || !badan);
    }
  }
  /** Yang membawa alat: gerakan tangan kirinya, kepala, dan wajah dulu, lalu alatnya. */
  private beralat(w: Warga, dt: number) {
    const { n, m } = w, alat = w.alat!, sibuk = this.d.sibuk(n), pakai = w.tahap === 'di' && !!w.kini?.pakai, kerja = pakai && !w.beres && w.kini!.pakai !== 'taruh', diam = w.tahap === 'di' || w.tahap === 'obrol';
    if (n.c.sedangJatuh) { alat.update(dt, n, false, true); return; }
    if (sibuk) { if (w.pudar > 0) { w.pudar = 0; n.c.sambungkan = true; m.main(null); n.c.usaiEkspresi(); } if (n.dipegang || n.patuh) alat.simpan(); else alat.update(dt, n, pakai, true); return; }
    if (pakai && w.kini!.pakai !== true) { const q = w.kini!.pakai as 'ambil' | 'taruh'; alat.tumpukan = TUMPUKAN[q]; alat.bawaBambu(q === 'ambil'); alat.update(dt, n, q === 'ambil' ? alat.punya < 1 : alat.punya > 0); this.wajah(w, dt, !alat.punya); return; } // selama bambunya di pundak tangannya tidak dipakai hal lain
    this.wajah(w, dt, diam && !pakai); alat.update(dt, n, kerja); if (w.gilir!.lumpur) alat.kotor(dt);
  }
  private wajah(w: Warga, dt: number, bergerak: boolean) {
    const { n, m } = w, tegur = w.tegur > 0; if (bergerak || tegur) { w.pudar = 0.8; if (!tegur) this.gerakkan(w, dt); } else if (w.pudar > 0 && (w.pudar -= dt) <= 0) m.main(null);
    const g = w.lawan ? gayaObrol(w.watak, w.lawan.watak, w.k) : null, terhalang = w.watak === 'pemarah' && (n.hadang ?? 0) > 0.8; m.mood = terhalang || this.d.marah(w.kunci) ? 'kesal' : g?.mood ?? TINGKAH[w.watak].mood; m.lihat = w.lawan ? 'lawan' : w.toleh > 0 || tegur || terhalang ? 'Farel' : null;
    if (w.pudar > 0 || m.lihat) { w.wajahnya = true; m.update(dt, w.lawan && this.dengar ? this.dengar.keras(n) : -1, w.titik, w.pudar > 0, n.c.root.position, !!n.duduk || w.tahap === 'jalan'); } else if (w.wajahnya) { w.wajahnya = false; n.c.usaiEkspresi(); }
  }
  /** Farel mendekat: ada yang melambai, ada yang tertawa sendiri, ada yang pura-pura tidak lihat. */
  private lirik(w: Warga, dt: number) {
    w.toleh -= dt; w.tegur -= dt; w.jeda -= dt; const f = this.d.farel, l = kuadrat(w.n, f.pos), g = TINGKAH[w.watak]; if (l > 36 || w.lawan || w.n.c.sedangJatuh) { w.tegur = Math.min(w.tegur, 0); return; } const marah = this.d.marah(w.kunci);
    if (w.toleh < -2.5) w.toleh = Math.random() < (marah ? 0.9 : g.menoleh) ? 1.5 + Math.random() * 2 : -Math.random();
    const kaget = w.watak === 'penakut', klip = marah ? 'geleng' : g.tegur; if (!klip || w.jeda > 0 || (kaget && (l > 9 || f.speed < 3.5)) || (w.watak === 'pemarah' && l > 7) || (w.n.duduk && !bisaDuduk(klip)) || w.sapu.dipegang || (w.tahap === 'di' && (w.kini?.klip[0] === 'dudukTanah' || w.kini?.pakai))) return;
    w.jeda = 45 + Math.random() * 30; w.tegur = 1.6; w.kt = 1.6; w.m.main(klip);
  }
  private gerakkan(w: Warga, dt: number) {
    if ((w.kt -= dt) > 0) return; const { m } = w; w.k++;
    const dengar = w.lawan ? this.dengar?.giliran(w.n) ?? null : null; if (dengar !== null) { const q: NamaKlip = dengar ? BICARA[(w.k + w.i) % 5] : 'angguk'; m.main(w.n.duduk && !bisaDuduk(q) ? null : q); w.kt = dengar ? 1.8 : 2.4; return; } // percakapannya sedang terdengar
    if (w.lawan) { // bergantian bicara dan mengangguk, sesekali tertawa
      const g = gayaObrol(w.watak, w.lawan.watak, w.k)?.klip; if (g) { m.main(w.t < 0.8 || (w.n.duduk && !bisaDuduk(g)) ? null : g); w.kt = 2; return; }
      const bicara = w.k % 2 === 1, k: NamaKlip = bicara ? BICARA[(w.k + w.i) % 5] : (w.k + w.i) % 3 ? 'angguk' : 'tertawa'; m.main(w.t < 0.8 ? null : k); w.kt = 2; return;
    }
    const daftar = w.kini?.klip; if (daftar?.[0] === 'dudukTanah') { if (m.klip !== 'dudukTanah') m.main('dudukTanah'); w.kt = 1; return; } if (!daftar?.length || m.klip) { m.main(null); w.kt = 0.8 + Math.random() * 2; return; } // jeda sebentar di antara dua gerakan
    if (!w.n.duduk && mengipas(this.d.s.hour, w.k)) { m.main('kipasTangan'); w.kt = 2.8 + Math.random() * 2; return; } // siang terik: mengipas muka dulu
    const g = TINGKAH[w.watak].klip, sela = w.k % 3 === 2 ? g[Math.floor(w.k / 3) % g.length] : null, k = sela && !(w.n.duduk && !bisaDuduk(sela)) ? sela : daftar[w.k % daftar.length], q = KLIP[k] as { lama: number; ulang?: boolean }; m.main(k); w.kt = !q.ulang ? q.lama + 0.8 + Math.random() * 2.5 : k === 'tertawa' || k === 'sorak' ? 2.1 : 3.5 + Math.random() * 4;
  }
}
