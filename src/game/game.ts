import * as THREE from 'three';
import { Input } from '../core/input';
import { jedaDunia, sfx } from '../core/audio';
import { buildWorld } from '../world/world';
import { pointBlocked, resolveCircle } from '../world/collision';
import { FISHING, MALL, MELATI, NAMA_RUANG, PLACES, TEMPAT, diTapak, jalur, padaJalan, walkHeight, terrainHeight, type NamaRuang, type P2 } from '../world/layout';
import { DENAH, KASUR, Ruang, titikRuang } from '../world/ruang';
import { Player, wrap } from '../actors/player';
import { part, type Look, type Pose } from '../actors/character';
import { Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import { Traffic } from '../actors/vehicles';
import { Hud } from '../ui/hud';
import { Menu, type Tuan } from '../ui/menu';
import { simpan, type Kaleng, type Letak, type Simpanan, type LetakSepeda } from '../core/simpan';
import type { Sepeda } from '../actors/sepeda';
import { Ball, Cats, Chickens, Crabs, Fishes } from './activities';
import { Sky } from './sky';
import { Suara } from './suara';
import { HOME_BY, NEED, PRICE, newState, rupiah } from './state';
import { BAB, MISI, babKini, maju, mulai, obrolan, pengingat, ringkas, sedang, segarkan, tawaran, type Kabar, type Kata, type Tokoh } from './misi';
import { ADEGAN, type Bidikan } from './adegan';
import { sebut, type Aku } from './aku';
import { Panggung } from '../ui/panggung';

const SIMPAN_TIAP = 60; // detik
const TAHAN_LEWATI = 0.8; // detik menahan tombol untuk melewati cutscene
const SAMPAI = 4; // penanda peta hilang kalau pemain sudah sedekat ini (m)
const DI_DALAM = { jarak: 4.2, pitch: 0.1 }; // batas kamera di dalam ruangan
interface Spot { x: number; z: number; r: number; ruang: NamaRuang | null; label: () => string | null; use: () => void }
interface Npc { c: Villager; x: number; z: number; yaw: number; pose: Pose; path?: P2[]; i: number; wait: number }
/** Sama dengan RDR 2: satu hari 48 menit, jadi satu jam di game = 2 menit sungguhan. */
const GAME_MIN_PER_SEC = 24 / 48;


export class Game implements Tuan {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 1, 0.12, 1400);
  s = newState(); input: Input; hud: Hud; player: Player; world; sky: Sky; ball: Ball; crabs: Crabs; fishes: Fishes; chickens: Chickens; cats: Cats; traffic: Traffic; ruang: Ruang;
  suara = new Suara();
  private npcs: Npc[] = []; private spots: Spot[] = []; private t = 0; private camDist = 5; private marker = new THREE.Group(); private honkT = 0; private warned = false; private busyPose: Pose | null = null;
  /** Tokoh yang bisa disorot kamera saat berbicara. */
  private tokoh: Record<string, Npc> = {};
  private adegan: { b: Bidikan[]; i: number; t: number; tahan: number; usai: () => void } | null = null;
  private sorot: { siapa: string; pos: THREE.Vector3; lihat: THREE.Vector3 } | null = null; private dekat = 0; private lihat = new THREE.Vector3();
  private penanda: P2 | null = null; private menu: Menu; private kaleng: Kaleng | null = null; private lama = 0; private sejakSimpan = 0; private tanda = ''; private gagal = false;
  /** Ruang cermin. Selama ada, ruang ini yang digambar dan dunia berhenti. */
  cermin: Panggung | null = null;
  /** Dunia berhenti selama menu jeda terbuka. */
  dijeda = false; /** Dimatikan alat ukur supaya tab yang tersembunyi tidak menghentikan pengukuran. */ bisaJeda = true; private mintaJeda = false; private kunciLagi = false;

  constructor(canvas: HTMLCanvasElement) {
    this.input = new Input(canvas); this.input.yaw = 0.5;
    this.world = buildWorld(this.scene); this.sky = new Sky(this.scene, this.world);
    this.player = new Player(this.scene); this.ruang = new Ruang(this.scene, this.camera, this.player.char.root);
    this.traffic = new Traffic(this.scene); this.crabs = new Crabs(this.scene); this.fishes = new Fishes(this.scene);
    this.chickens = new Chickens(this.scene, [[-30, -34.5], [2, -56], [20, -38], [-71, -42]]);
    this.cats = new Cats(this.scene, [[-24.6, -38.2], [-3.4, -28.6]]);
    this.ball = new Ball(this.scene, (east) => this.goal(east));
    this.hud = new Hud(); this.hud.lepasMouse = () => this.input.lepas(); this.hud.isi = (t) => sebut(t, this.s.aku);
    const cone = part(this.marker, new THREE.ConeGeometry(0.28, 0.5, 4), 0xf7c93e, 0, 0, 0); cone.rotation.x = Math.PI; cone.castShadow = false; this.scene.add(this.marker);
    this.setupNpcs(); this.setupSpots();
    this.input.saatLepas = () => { if (this.hud.started && !this.dijeda) this.mintaJeda = this.kunciLagi = true; };
    addEventListener('visibilitychange', () => { if (document.hidden && this.hud.started) { this.simpanOtomatis(); this.mintaJeda ||= !this.dijeda; } });
    addEventListener('pagehide', () => this.simpanOtomatis());
    this.menu = new Menu(this); this.menu.utama();
  }

  // ---------- simpan, muat, jeda ----------
  get aman() { return this.hud.started && !this.hud.blocking && !this.busyPose; }
  mulai(k: Kaleng, d: Simpanan | null, aku?: Aku) {
    const p = this.player, bebas = (q: Letak) => !pointBlocked(q.x, walkHeight(q.x, q.z) + 0.5, q.z);
    this.kaleng = k;
    if (d) {
      Object.assign(this.s, d.s); this.lama = d.lama; this.penanda = d.penanda; // objeknya tetap sama karena titik interaksi memegang rujukannya
      const taruh = (q: LetakSepeda, b: Sepeda) => { if (!bebas(q)) return; p.parkBike(q.x, q.z, q.yaw, b); if (q.roboh) p.robohkan(b, q.roboh, 0, true); }; taruh(d.sepeda, p.milik);
      if (d.sepedaWarga.length === p.warga.length) d.sepedaWarga.forEach((q, i) => taruh(q, p.warga[i]));
      // peta bisa berubah sejak disimpan: kalau tempatnya sekarang tertutup bangunan, mulai dari rumah
      if (d.ruang) { this.ruang.masuk(d.ruang); p.teleport(d.pemain.x, d.pemain.z); p.yaw = d.pemain.yaw; }
      else if (bebas(d.pemain)) { p.teleport(d.pemain.x, d.pemain.z); p.yaw = d.pemain.yaw; if (d.naik) p.toggleBike(p.warga[d.pinjam] ?? p.milik); }
      this.input.yaw = p.yaw + Math.PI;
    }
    this.suara.lupakanJam(); jedaDunia(false);
    if (aku) this.s.aku = { ...aku };
    p.char.pakai(this.s.aku); this.menu.tutup(); this.hud.mulai(); this.input.aktif = true;
    this.simpanOtomatis();
    if (babKini(this.s) === this.s.bab || !babKini(this.s)) this.hud.toast(ringkas(this.s).tugas, 3.5);
  }
  simpan() {
    if (!this.kaleng || !this.aman) return false;
    const p = this.player, letak = (b: Sepeda): LetakSepeda => ({ x: b.root.position.x, z: b.root.position.z, yaw: b.root.rotation.y, ...(b.roboh && { roboh: b.roboh }) }), ok = simpan(this.kaleng, {
      waktu: Date.now(), lama: Math.round(this.lama), s: this.s, naik: p.riding, ruang: this.ruang.aktif, penanda: this.penanda,
      pemain: { x: p.pos.x, z: p.pos.z, yaw: p.yaw }, sepeda: letak(p.milik), sepedaWarga: p.warga.map(letak), pinjam: p.riding ? p.warga.indexOf(p.bike) : -1,
    });
    this.sejakSimpan = 0; this.tanda = this.tandaKini();
    return ok;
  }
  private tandaKini() { const s = this.s; return `${JSON.stringify([s.aku, s.misi, s.tamat, s.lacak, s.bab])}/${s.day}/${this.penanda?.x},${this.penanda?.z}`; }
  private simpanOtomatis() {
    if (!this.kaleng || !this.aman) return; // di tengah dialog atau minigame: simpanan terakhir yang dipakai
    if (this.simpan()) { this.gagal = false; this.hud.tersimpan(); }
    else if (!this.gagal) { this.gagal = true; this.hud.toast('Progres gagal disimpan. Penyimpanan browser penuh atau diblokir.', 6); }
  }
  dataPeta() {
    const p = this.player, b = p.milik.root.position, q = ringkas(this.s);
    return { dasar: this.hud.petaBesar, tugas: q.tugas, pemain: { x: p.pos.x, z: p.pos.z, yaw: p.yaw }, tujuan: q.di, sepeda: p.riding && p.bike === p.milik ? null : { x: b.x, z: b.z }, penanda: this.penanda };
  }
  tandai(p: P2 | null) { this.penanda = p; }
  panggung(a: Aku, bingkai: HTMLElement) { this.tutupPanggung(); return (this.cermin = new Panggung(a, bingkai)); }
  tutupPanggung() { this.cermin?.tutup(); this.cermin = null; }
  gantiAku(a: Aku) { this.s.aku = { ...a }; this.player.char.pakai(a); }
  lacak(id: string) { this.s.lacak = id; }
  private jeda(buka: 'jeda' | 'peta' | 'buku' = 'jeda') {
    jedaDunia(true); this.mintaJeda = false; this.dijeda = true; this.kunciLagi ||= this.input.terkunci;
    this.input.lepas(); this.input.aktif = false; this.menu[buka]();
  }
  lanjut() {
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
      Ibu: this.npc(W.ibu, PLACES.ibu, 0),
      'Bu Tini': this.npc(W.warung, TEMPAT.warung, TEMPAT.warung.rot),
      Udin: this.npc(W.udin, PLACES.udin, 0.2),
      Siti: this.npc(W.siti, PLACES.siti, -2.2, 'masak'),
      'Mas Penjual': this.npc(W.toko, { x: 244, z: -51 }, 0),
      'Pak RT': this.npc(W.pakrt, PLACES.pakRt, TEMPAT.pos.rot),
    };
    this.npc(W.anakRental, diTapak(TEMPAT.rental, 2.2, 4.3), TEMPAT.rental.rot + 0.3);
    const walk = (look: Look, path: P2[]) => this.npc(look, path[0], 0, 'jalan', path);
    // warga berjalan bolak-balik mengikuti lengkung gang
    const rute = (nama: string, dari: number, sampai: number, sisi: number): P2[] => { const j = jalur(nama), pergi: P2[] = []; for (let s = dari; s <= sampai; s += 5) pergi.push(padaJalan(j, s, sisi)); return [...pergi, ...pergi.slice(1, -1).reverse()]; };
    walk(W.bapak, rute('melati', 12, MELATI.panjang - 12, -1));
    walk(W.ibuPasar, rute('kebon', 4, jalur('kebon').panjang - 4, 0.3));
    walk(W.anakBola, [{ x: -50, z: 38 }, { x: -44, z: 60 }, { x: -30, z: 64 }]);
    walk(W.orangKota, [{ x: 210, z: -5.2 }, { x: 292, z: -5.2 }]);
    walk(W.ibuKota, [{ x: 262, z: -16 }, { x: 256, z: -32 }, { x: 272, z: -48 }, { x: 276, z: -28 }]);
  }

  private setupSpots() {
    const s = this.s, h = this.hud, add = (p: P2, r: number, label: () => string | null, use: () => void, ruang: NamaRuang | null = null) => this.spots.push({ ...p, r, label, use, ruang });
    add(PLACES.ibu, 2, () => 'Ngobrol sama Ibu', () => this.ngobrol('Ibu', () => h.say([['Ibu', s.hour > 17 ? 'Udah sore, mandi dulu sana!' : 'Main boleh, asal magrib udah di rumah.']])));
    add(PLACES.udin, 2, () => 'Ngobrol sama Udin', () => this.ngobrol('Udin', () => h.say([['Udin', 'Kapan-kapan main bola lagi, yuk.']])));
    add(PLACES.siti, 1.8, () => (sedang(s, 'masakMasakan', 'masak') ? null : 'Ngobrol sama Siti'), () => this.ngobrol('Siti', () => h.say([['Siti', 'masakMasakan' in s.tamat ? 'Kapan-kapan masak lagi, yuk!' : 'Lagi bikin tungku, nih. Nanti kalau udah jadi kuajak, ya.']])));
    add(PLACES.tungku, 2.4, () => (sedang(s, 'masakMasakan', 'masak') ? 'Mulai masak' : null), () => this.cook());
    add(PLACES.pakRt, 2, () => 'Sapa Pak RT', () => this.ngobrol('Pak RT', () => h.say([['Pak RT', 'Main yang jauh boleh, tapi magrib pulang, ya. Nanti ibumu teriak sekampung.']])));
    for (const n of NAMA_RUANG) {
      add(titikRuang(n, DENAH[n].luar), 1.1, () => `Masuk ${n}`, () => this.pindahRuang(n));
      add(titikRuang(n, [0, DENAH[n].D - 0.35]), 0.95, () => 'Keluar', () => this.pindahRuang(null), n);
    }
    add(KASUR, 1, () => 'Tidur sampai besok', () => h.ask('Rumah', 'Tidur sampai besok pagi?', [{ text: 'Tidur', run: () => this.sleep('Zzz...') }, { text: 'Nanti dulu' }]), 'rumah');
    add(PLACES.warung, 2.6, () => obrolan(s, 'Bu Tini')?.o.label ?? 'Jajan di warung', () => this.ngobrol('Bu Tini', () => this.warung()));
    add(PLACES.rental, 1.9, () => `Main PS 30 menit (${rupiah(PRICE.ps)})`, () => this.pay(PRICE.ps, () => h.fade('Main PS... satu ronde lagi... satu ronde lagi...', () => { s.hour += 0.5; h.toast('Menang 3-2 lawan anak gang sebelah!'); })));
    for (const f of FISHING) add(f, 3, () => 'Nangkep ikan', () => this.fish());
    const ride = (to: P2, name: string) => () => {
      if (this.player.riding) return h.toast('Turun dulu dari sepeda');
      h.ask('Kenek Angkot', `${name}, ${name}! ${rupiah(PRICE.angkot)} aja, Dek!`, [{ text: `Naik (${rupiah(PRICE.angkot)})`, run: () => this.pay(PRICE.angkot, () => h.fade(`Naik angkot ke ${name}...`, () => { s.hour += 0.25; this.player.teleport(to.x, to.z); this.input.yaw = to.x > 100 ? 0 : Math.PI; })) }, { text: 'Nggak jadi' }]);
    };
    add(PLACES.halteKampung, 2.4, () => 'Naik angkot ke kota', ride({ x: PLACES.halteKota.x, z: -5 }, 'Kota'));
    add(PLACES.halteKota, 2.4, () => 'Naik angkot ke kampung', ride(PLACES.halteKampung, 'Kampung'));
    add({ x: 244, z: -47.4 }, 3.2, () => 'Lihat mainan', () => this.toyShop());
    add({ x: 282, z: -52 }, 3.6, () => `Main ding dong (${rupiah(PRICE.dingdong)})`, () => this.pay(PRICE.dingdong, () => h.timing('Hajar bosnya!', 1.9, 0.16, (ok) => { ok ? sfx.win() : sfx.fail(); h.toast(ok ? 'Tamat! Namamu masuk papan skor' : 'Game over. Koinnya habis...'); })));
    add({ x: 277.4, z: -30 }, 2.2, () => `Beli es krim (${rupiah(PRICE.esKrim)})`, () => this.pay(PRICE.esKrim, () => { this.player.boost = 90; h.toast('Segar! Larimu lebih cepat sebentar'); }));
  }

  /** Masuk ke ruangan, atau keluar ke depan pintunya kalau `n` null. */
  private pindahRuang(n: NamaRuang | null) {
    const p = this.player, { ruang, hud } = this, dari = ruang.aktif;
    if (p.riding) return hud.toast('Turun dulu dari sepeda');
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
  private earn(n: number) { this.s.money += n; sfx.win(); this.hud.toast(`+${rupiah(n)}`); }

  // ---------- misi ----------
  /** Umumkan perpindahan misi, lalu jalankan perpindahan lanjutannya. */
  private periksa(...awal: Kabar[]) {
    const kabar = [...awal, ...segarkan(this.s)], tamat = kabar.find((k) => k.jenis === 'tamat'), baru = kabar.find((k) => k.jenis === 'mulai' && !MISI[k.id].bab);
    if (tamat) { sfx.win(); this.hud.kabar('Tugas selesai', MISI[tamat.id].judul, 'Tercatat di Buku Tulis'); }
    else if (baru) this.hud.kabar('Tugas baru', MISI[baru.id].judul, ringkas({ ...this.s, lacak: baru.id }).tugas);
    if (tamat && MISI[tamat.id].bab && !babKini(this.s)) this.hud.toast('Semua quest prototipe selesai!', 5);
  }
  /** Obrolan misi lebih dulu, lalu pengingat, lalu tawaran misi sampingan, lalu obrolan biasa. */
  private ngobrol(t: Tokoh, biasa: () => void) {
    const s = this.s, h = this.hud, ada = obrolan(s, t);
    if (ada) {
      const { id, o } = ada; let kata: Kata[] = o.kata;
      if (o.bayar) { if (s.money >= o.bayar) { s.money -= o.bayar; sfx.coin(); } else kata = o.kurang ?? kata; }
      return h.say(kata, () => { o.efek?.(s); this.periksa(maju(s, id)); if (o.hadiah) this.earn(o.hadiah); });
    }
    const ingat = pengingat(s, t); if (ingat) return h.say(ingat);
    const id = tawaran(s, t); if (!id) return biasa();
    const m = MISI[id].tawaran!;
    h.ask(t, m.kata, [{ text: m.terima, run: () => this.periksa(mulai(s, id)) }, { text: 'Nanti ya' }]);
  }

  // ---------- cutscene dan kamera dialog ----------
  /** Bab baru: putar adegannya, lalu tampilkan kartunya. Ditandai setelah selesai, jadi kalau game ditutup di tengah jalan adegannya diulang. */
  private bukaBab() {
    const id = babKini(this.s); if (!this.kaleng || !this.aman || this.ruang.aktif || !id || id === this.s.bab) return;
    const bab = BAB[id], usai = () => { this.s.bab = id; this.hud.kartu(bab.nomor, bab.judul); };
    bab.adegan ? this.putar(bab.adegan, usai) : usai();
  }
  putar(nama: string, usai: () => void) {
    this.hud.prompt(null); this.hud.adegan = true; this.adegan = { b: ADEGAN[nama], i: -1, t: 0, tahan: 0, usai }; this.bidikan();
  }
  private bidikan() {
    const a = this.adegan!; a.i++; a.t = 0;
    if (a.i >= a.b.length) { this.adegan = null; this.hud.adegan = false; return a.usai(); }
    const k = a.b[a.i].kata; if (k) this.hud.say(k);
  }
  private jalanAdegan(dt: number) {
    const a = this.adegan!; a.t += dt;
    a.tahan = this.input.held('interaksi') ? a.tahan + dt : 0; this.hud.lewati(Math.min(1, a.tahan / TAHAN_LEWATI));
    if (a.tahan >= TAHAN_LEWATI) a.i = a.b.length;
    if (a.i >= a.b.length || (a.t >= a.b[a.i].lama && !this.hud.pembicara)) this.bidikan();
  }
  private kameraAdegan() {
    const a = this.adegan!, b = a.b[a.i], q = Math.min(1, a.t / b.lama), e = q * q * (3 - 2 * q), c = this.camera, L = THREE.MathUtils.lerp;
    const di = (m: number[], n: number[] = m) => [0, 1, 2].map((i) => L(m[i], n[i], e)) as [number, number, number], p = di(b.dari, b.ke);
    p[1] = Math.max(p[1], walkHeight(p[0], p[2]) + 0.4);
    c.position.set(...p); this.lihat.set(...di(b.lihat, b.lihatKe)); c.lookAt(this.lihat); c.fov = 46; c.updateProjectionMatrix(); this.dekat = 0; this.sorot = null;
  }
  /** Geser kamera ke samping pemain dan lawan bicaranya. Kalau tempatnya sempit, kamera biasa dipakai. */
  private kameraDialog(dt: number) {
    const siapa = this.hud.pembicara, n = siapa ? this.tokoh[siapa] : undefined, p = this.player, c = this.camera;
    if (n && siapa !== this.sorot?.siapa) this.sorot = this.cariSorot(siapa!, n);
    const aktif = !!n && !!this.sorot;
    if (n && !p.riding) p.yaw += wrap(Math.atan2(n.x - p.pos.x, n.z - p.pos.z) - p.yaw) * Math.min(1, dt * 8);
    this.dekat = Math.max(0, Math.min(1, this.dekat + (aktif ? dt : -dt) * 2.2));
    if (!this.sorot) return;
    if (!this.dekat) { this.sorot = null; return; }
    const e = this.dekat * this.dekat * (3 - 2 * this.dekat); c.position.lerp(this.sorot.pos, e); this.lihat.lerp(this.sorot.lihat, e);
  }
  private cariSorot(siapa: string, n: Npc) {
    const p = this.player.pos, dx = n.x - p.x, dz = n.z - p.z, l = Math.hypot(dx, dz); if (l > 6 || l < 0.1) return null;
    const ux = dx / l, uz = dz / l, mx = (p.x + n.x) / 2, mz = (p.z + n.z) / 2, y = p.y + 1.1, jauh = 2.3 + l * 0.45, c = this.camera.position;
    const calon = [1, -1].map((s) => ({ x: mx - uz * s * jauh * 0.82 - ux * jauh * 0.57, z: mz + ux * s * jauh * 0.82 - uz * jauh * 0.57 })).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
    for (const q of calon) {
      let bebas = true;
      for (let t = 0.1; t <= 1.05 && bebas; t += 0.08) bebas = !pointBlocked(mx + (q.x - mx) * t, y + 0.35 * t, mz + (q.z - mz) * t);
      if (bebas) return { siapa, pos: new THREE.Vector3(q.x, Math.max(y + 0.4, walkHeight(q.x, q.z) + 0.6), q.z), lihat: new THREE.Vector3(mx + ux * l * 0.15, y - 0.05, mz + uz * l * 0.15) };
    }
    return null;
  }
  private cook() {
    const s = this.s, h = this.hud, steps = ['Nyalain api', 'Aduk pelan-pelan', 'Angkat sebelum gosong']; let good = 0;
    this.busyPose = 'masak';
    const next = (i: number) => h.timing(steps[i], 1.1 + i * 0.25, 0.26 - i * 0.03, (ok) => {
      if (ok) good++; ok ? sfx.coin() : sfx.fail();
      if (i < 2) return next(i + 1);
      this.busyPose = null;
      h.say([['Siti', good === 3 ? 'Enak banget! Kayak masakan restoran!' : good ? 'Lumayan! Agak gosong dikit, tapi enak.' : 'Gosong semua... tapi seru, sih.'], ['Siti', 'Tetangga pada beli, nih. Bagianmu tiga ribu.'], ['Siti', 'Di Mall Ceria ada mobil balap baru, lho. Ke kota bisa naik angkot atau sepeda.']], () => { s.ikan -= NEED.ikan; s.kepiting -= NEED.kepiting; this.periksa(maju(s, 'masakMasakan')); this.earn(3000); });
    });
    next(0);
  }
  private warung() {
    const s = this.s, h = this.hud;
    const sell = s.ikan * PRICE.ikan + s.kepiting * PRICE.kepiting;
    h.ask('Bu Tini', 'Mau apa, Dek?', [
      { text: `Es lilin, lari lebih cepat (${rupiah(PRICE.esLilin)})`, run: () => this.pay(PRICE.esLilin, () => { this.player.boost = 60; h.toast('Segar!'); }) },
      ...(sell ? [{ text: `Jual semua tangkapan (${rupiah(sell)})`, run: () => { s.ikan = s.kepiting = 0; this.periksa(); this.earn(sell); } }] : []),
      { text: 'Lihat-lihat aja' },
    ]);
  }
  private toyShop() {
    const s = this.s, h = this.hud;
    if (s.mainan) return h.say([['Mas Penjual', 'Mobil balapnya dirawat, ya. Baterainya jangan lupa dicopot.']]);
    h.ask('Mas Penjual', `Mobil balap 4WD, tinggal satu! ${rupiah(PRICE.mainan)} aja.`, [
      { text: `Beli (${rupiah(PRICE.mainan)})`, run: () => {
        if (s.money < PRICE.mainan) return h.say([['Mas Penjual', 'Uangnya belum cukup, Dek. Ikan sama yuyu laku dijual di warung, lho.']]);
        this.pay(PRICE.mainan, () => { s.mainan = true; this.periksa(); sfx.win(); h.toast('Dapat mobil balap!'); });
      } }, { text: 'Lihat dulu' }]);
  }
  private fish() {
    sfx.splash();
    this.hud.timing('Tunggu ikannya lewat, lalu tangkap', 1.35, 0.2, (ok) => {
      sfx.splash();
      if (ok) { this.s.ikan++; this.periksa(); sfx.coin(); this.hud.toast('Dapat ikan!'); } else this.hud.toast('Yah, lepas. Coba lagi!');
    });
  }
  private goal(east: boolean) {
    if (!east) { sfx.fail(); return this.hud.toast('Itu gawang sendiri!'); }
    sfx.win(); this.hud.toast('GOOOL!');
    if (sedang(this.s, 'anakLapangan', 'cetakGol')) { this.s.goals++; this.periksa(); }
  }
  private sleep(text: string, fine = 0) {
    this.hud.fade(text, () => {
      const s = this.s; s.day++; s.hour = 6.5; s.money = Math.max(0, s.money - fine); this.warned = false; this.suara.lupakanJam();
      if (this.player.riding) this.player.toggleBike();
      this.ruang.masuk('rumah'); this.player.teleport(KASUR.x, KASUR.z); this.player.yaw = Math.PI / 2; this.input.yaw = 0.6;
      this.hud.toast(fine ? `Uang jajan dipotong ${rupiah(fine)}` : 'Selamat pagi!');
    });
  }

  step(dt: number) {
    const { s, hud, input, player: p } = this;
    if (this.cermin) return this.cermin.update(dt);
    if (this.dijeda) return;
    // layar yang sedang memudar tidak bisa dijeda, jadi permintaannya ditunggu
    if (hud.started && this.bisaJeda && !hud.busyFade && (this.mintaJeda || input.hit('jeda'))) return this.jeda();
    if (this.bisaJeda && this.aman && input.hit('peta')) return this.jeda('peta');
    if (this.bisaJeda && this.aman && input.hit('buku')) return this.jeda('buku');
    if (hud.started) this.lama += dt;
    this.t += dt;
    // tombol yang menutup dialog tidak boleh sekaligus memicu interaksi baru
    const wasBlocking = hud.blocking; hud.update(dt, input);
    if (this.adegan) this.jalanAdegan(dt); else if (!wasBlocking) this.bukaBab();
    const free = !wasBlocking && !hud.blocking;
    if (free) {
      s.hour += (dt * GAME_MIN_PER_SEC) / 60;
      if (s.hour > 17.75 && !this.warned) { this.warned = true; hud.toast('Bentar lagi magrib. Pulang, yuk!', 5); }
      if (s.hour > HOME_BY) this.sleep(Math.hypot(p.pos.x - PLACES.rumah.x, p.pos.z - PLACES.rumah.z) < 14 ? 'Udah malam. Waktunya tidur.' : 'Kamu dijemput Bapak naik motor. Diomelin sepanjang jalan.', Math.hypot(p.pos.x - PLACES.rumah.x, p.pos.z - PLACES.rumah.z) < 14 ? 0 : 500);
    }
    p.update(dt, free ? input : null, input.yaw);
    if (this.busyPose) p.char.update(dt, this.busyPose);
    if (!this.ruang.aktif) this.duniaLuar(dt); else this.traffic.senyap();
    this.interact(free);
    const target = ringkas(s).di;
    this.marker.visible = !!target && hud.started && !hud.adegan && !hud.pembicara;
    if (target) { this.marker.position.set(target.x, Math.max(0, terrainHeight(target.x, target.z)) + 2.5 + Math.sin(this.t * 3) * 0.14, target.z); this.marker.rotation.y = this.t * 1.6; }
    hud.status(s); hud.map(p.pos.x, p.pos.z, p.yaw, target, this.penanda);
    if (free && this.penanda && Math.hypot(this.penanda.x - p.pos.x, this.penanda.z - p.pos.z) < SAMPAI) { this.penanda = null; hud.toast('Sampai di penandamu'); }
    this.moveCamera(dt); this.sky.update(s.hour, this.adegan ? this.lihat : p.pos); p.char.lepasAlas(!!this.ruang.aktif); this.ruang.update(this.sky.malam, this.sky.cakrawala, p.pos, this.sky.sun.castShadow);
    this.suara.update(dt, s.hour, p, input.yaw, !!this.ruang.aktif);
    input.endFrame();
    this.sejakSimpan += dt; if (this.aman && (this.sejakSimpan > SIMPAN_TIAP || this.tanda !== this.tandaKini())) this.simpanOtomatis();
  }

  /** Lalu lintas, hewan, bola, dan warga. Berhenti selama pemain di dalam ruangan. */
  private duniaLuar(dt: number) {
    const p = this.player;
    this.honkT -= dt; const rem = this.traffic.update(dt, p.pos); if (rem && this.honkT < 0) { this.honkT = 2; sfx.honk(rem.pos, rem.motor); }
    resolveCircle(p.pos, 0.3);
    this.ball.update(dt, p); this.crabs.update(dt, p); this.fishes.update(dt, this.t, p); this.chickens.update(dt, p, this.t, this.s.hour); this.cats.update(dt, p, this.t); this.world.update(dt, this.camera.position);
    this.updateNpcs(dt);
  }

  private interact(free: boolean) {
    const p = this.player, { hud, input } = this;
    if (!free || p.aksi) return hud.prompt(null);
    let label: string | null = null, use: (() => void) | null = null, best = 1;
    if (p.riding) { label = 'Turun dari sepeda'; use = () => p.naikTurun(); best = 0.75; }
    else if (!this.ruang.aktif) {
      const crab = this.crabs.near(p.pos);
      if (crab) { label = 'Tangkap yuyu'; best = 0; use = () => { this.crabs.take(crab); this.s.kepiting++; this.periksa(); sfx.splash(); sfx.coin(); hud.toast('Dapat yuyu!'); }; }
      const { b, d } = p.sepedaDekat();
      if (d / 1.4 < best) { best = d / 1.4; label = b === p.milik ? 'Naik sepeda' : `Pinjam ${b.gaya.nama}`; use = () => p.naikTurun(b); }
    }
    for (const q of this.spots) {
      if (q.ruang !== this.ruang.aktif) continue;
      const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z) / q.r; if (d >= best) continue;
      const l = q.label(); if (l) { best = d; label = l; use = q.use; }
    }
    hud.prompt(label);
    if (use && input.hit('interaksi')) { hud.prompt(null); use(); }
  }

  private updateNpcs(dt: number) {
    const p = this.player.pos;
    for (const n of this.npcs) {
      const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz); let pose = n.pose, want = n.yaw;
      if (n.path) {
        const q = n.path[n.i], ex = q.x - n.x, ez = q.z - n.z, l = Math.hypot(ex, ez);
        if (l < 0.3) { n.i = (n.i + 1) % n.path.length; n.wait = 1 + Math.random() * 3; }
        n.wait -= dt;
        if (n.wait > 0 || d < 1.3) pose = 'diam'; else { n.x += (ex / l) * 1.4 * dt; n.z += (ez / l) * 1.4 * dt; want = n.yaw = Math.atan2(ex, ez); }
      }
      if (d < 3.2 && pose !== 'jalan') want = Math.atan2(dx, dz);
      const r = n.c.root; r.rotation.y += wrap(want - r.rotation.y) * Math.min(1, dt * 7);
      r.position.set(n.x, walkHeight(n.x, n.z), n.z);
      r.visible = Math.hypot(n.x - this.camera.position.x, n.z - this.camera.position.z) < 60; n.c.detail(d); if (r.visible) n.c.update(dt, pose, 1.4);
      if (d < 0.5 && d > 0.01) { p.x += (dx / d) * (0.5 - d); p.z += (dz / d) * (0.5 - d); }
    }
  }

  private moveCamera(dt: number) {
    const p = this.player.pos, { input } = this, c = this.camera;
    if (this.adegan) return this.kameraAdegan();
    if (!this.hud.started) { // pemandangan judul
      const a = this.t * 0.03; c.position.set(-52 + Math.sin(a) * 6, 15, 36 + Math.cos(a) * 4); c.lookAt(-6, 2, -18); return;
    }
    if (input.held('putarKiri')) input.yaw += dt * 2; if (input.held('putarKanan')) input.yaw -= dt * 2;
    const dalam = this.ruang.aktif, pitch = dalam ? Math.max(DI_DALAM.pitch, input.pitch) : input.pitch;
    const want = dalam ? Math.min(DI_DALAM.jarak, input.dist) : input.dist + (this.player.riding ? 1.4 : 0), cy = Math.cos(pitch), sy = Math.sin(pitch);
    const dx = Math.sin(input.yaw) * cy, dz = Math.cos(input.yaw) * cy, ty = p.y + 1.15;
    let d = want;
    // di dalam ruangan, sisi yang menghalangi disembunyikan (world/ruang.ts), jadi kameranya tidak perlu mendekat
    if (!dalam) for (let q = 0.5; q <= want; q += 0.2) if (pointBlocked(p.x + dx * q, ty + sy * q, p.z + dz * q)) { d = Math.max(0.9, q - 0.3); break; }
    this.camDist = d < this.camDist ? d : this.camDist + (d - this.camDist) * Math.min(1, dt * 5);
    const x = p.x + dx * this.camDist, z = p.z + dz * this.camDist; let y = Math.max(ty + sy * this.camDist, Math.max(walkHeight(x, z), -0.1) + 0.3);
    if (Math.abs(p.x - MALL.x) < MALL.hw && Math.abs(p.z - MALL.z) < MALL.hd + 5) y = Math.min(y, 5);
    c.position.set(x, y, z); this.lihat.set(p.x, ty, p.z); this.kameraDialog(dt); c.lookAt(this.lihat);
    const fov = 52 + (this.player.riding ? Math.min(8, this.player.speed * 0.7) : 0); c.fov += (fov - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix();
  }
}
