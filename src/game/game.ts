import * as THREE from 'three';
import { Input } from '../core/input';
import { jedaDunia, sfx } from '../core/audio';
import { buildWorld } from '../world/world';
import { pointBlocked, resolveCircle } from '../world/collision';
import { FISHING, MALL, MELATI, PLACES, TEMPAT, diTapak, jalur, padaJalan, walkHeight, terrainHeight, type P2 } from '../world/layout';
import { Player, wrap } from '../actors/player';
import { part, type Look, type Pose } from '../actors/character';
import { Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import { Traffic } from '../actors/vehicles';
import { Hud } from '../ui/hud';
import { Menu, type Tuan } from '../ui/menu';
import { simpan, type Kaleng, type Letak, type Simpanan } from '../core/simpan';
import { Ball, Cats, Chickens, Crabs, Fishes } from './activities';
import { Sky } from './sky';
import { Suara } from './suara';
import { HOME_BY, NEED, PRICE, Q, QUESTS, newState, refresh, rupiah } from './state';

const SIMPAN_TIAP = 60; // detik
const SAMPAI = 4; // penanda peta hilang kalau pemain sudah sedekat ini (m)
interface Spot { x: number; z: number; r: number; label: () => string | null; use: () => void }
interface Npc { c: Villager; x: number; z: number; yaw: number; pose: Pose; path?: P2[]; i: number; wait: number }
/** Sama dengan RDR 2: satu hari 48 menit, jadi satu jam di game = 2 menit sungguhan. */
const GAME_MIN_PER_SEC = 24 / 48;


export class Game implements Tuan {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 1, 0.12, 1400);
  s = newState(); input: Input; hud: Hud; player: Player; world; sky: Sky; ball: Ball; crabs: Crabs; fishes: Fishes; chickens: Chickens; cats: Cats; traffic: Traffic;
  suara = new Suara();
  private npcs: Npc[] = []; private spots: Spot[] = []; private t = 0; private camDist = 5; private marker = new THREE.Group(); private honkT = 0; private warned = false; private busyPose: Pose | null = null;
  private penanda: P2 | null = null; private menu: Menu; private kaleng: Kaleng | null = null; private lama = 0; private sejakSimpan = 0; private tanda = ''; private gagal = false;
  /** Dunia berhenti selama menu jeda terbuka. */
  dijeda = false; /** Dimatikan alat ukur supaya tab yang tersembunyi tidak menghentikan pengukuran. */ bisaJeda = true; private mintaJeda = false; private kunciLagi = false;

  constructor(canvas: HTMLCanvasElement) {
    this.input = new Input(canvas); this.input.yaw = 0.5;
    this.world = buildWorld(this.scene); this.sky = new Sky(this.scene, this.world);
    this.player = new Player(this.scene);
    this.traffic = new Traffic(this.scene); this.crabs = new Crabs(this.scene); this.fishes = new Fishes(this.scene);
    this.chickens = new Chickens(this.scene, [[-30, -34.5], [2, -56], [20, -38], [-71, -42]]);
    this.cats = new Cats(this.scene, [[-24.6, -38.2], [-3.4, -28.6]]);
    this.ball = new Ball(this.scene, (east) => this.goal(east));
    this.hud = new Hud(); this.hud.lepasMouse = () => this.input.lepas();
    const cone = part(this.marker, new THREE.ConeGeometry(0.28, 0.5, 4), 0xf7c93e, 0, 0, 0); cone.rotation.x = Math.PI; cone.castShadow = false; this.scene.add(this.marker);
    this.setupNpcs(); this.setupSpots();
    this.input.saatLepas = () => { if (this.hud.started && !this.dijeda) this.mintaJeda = this.kunciLagi = true; };
    addEventListener('visibilitychange', () => { if (document.hidden && this.hud.started) { this.simpanOtomatis(); this.mintaJeda ||= !this.dijeda; } });
    addEventListener('pagehide', () => this.simpanOtomatis());
    this.menu = new Menu(this); this.menu.utama();
  }

  // ---------- simpan, muat, jeda ----------
  get aman() { return this.hud.started && !this.hud.blocking && !this.busyPose; }
  mulai(k: Kaleng, d: Simpanan | null) {
    const p = this.player, bebas = (q: Letak) => !pointBlocked(q.x, walkHeight(q.x, q.z) + 0.5, q.z);
    this.kaleng = k;
    if (d) {
      Object.assign(this.s, d.s); this.lama = d.lama; this.penanda = d.penanda; // objeknya tetap sama karena titik interaksi memegang rujukannya
      if (bebas(d.sepeda)) p.parkBike(d.sepeda.x, d.sepeda.z, d.sepeda.yaw);
      // peta bisa berubah sejak disimpan: kalau tempatnya sekarang tertutup bangunan, mulai dari rumah
      if (bebas(d.pemain)) { p.teleport(d.pemain.x, d.pemain.z); p.yaw = d.pemain.yaw; if (d.naik) p.toggleBike(); }
      this.input.yaw = p.yaw + Math.PI;
    }
    this.suara.lupakanJam(); jedaDunia(false);
    this.menu.tutup(); this.hud.mulai(); this.input.aktif = true;
    this.hud.toast(QUESTS[this.s.quest].goal(this.s), 3.5);
    this.simpanOtomatis();
  }
  simpan() {
    if (!this.kaleng || !this.aman) return false;
    const p = this.player, b = p.bike.root, ok = simpan(this.kaleng, {
      waktu: Date.now(), lama: Math.round(this.lama), s: this.s, naik: p.riding, penanda: this.penanda,
      pemain: { x: p.pos.x, z: p.pos.z, yaw: p.yaw }, sepeda: { x: b.position.x, z: b.position.z, yaw: b.rotation.y },
    });
    this.sejakSimpan = 0; this.tanda = this.tandaKini();
    return ok;
  }
  private tandaKini() { return `${this.s.quest}/${this.s.day}/${this.penanda?.x},${this.penanda?.z}`; }
  private simpanOtomatis() {
    if (!this.kaleng || !this.aman) return; // di tengah dialog atau minigame: simpanan terakhir yang dipakai
    if (this.simpan()) { this.gagal = false; this.hud.tersimpan(); }
    else if (!this.gagal) { this.gagal = true; this.hud.toast('Progres gagal disimpan. Penyimpanan browser penuh atau diblokir.', 6); }
  }
  dataPeta() {
    const p = this.player, b = p.bike.root.position, q = QUESTS[this.s.quest];
    return { dasar: this.hud.petaBesar, tugas: q.goal(this.s), pemain: { x: p.pos.x, z: p.pos.z, yaw: p.yaw }, tujuan: q.at(this.s), sepeda: p.riding ? null : { x: b.x, z: b.z }, penanda: this.penanda };
  }
  tandai(p: P2 | null) { this.penanda = p; }
  private jeda(peta = false) {
    jedaDunia(true); this.mintaJeda = false; this.dijeda = true; this.kunciLagi ||= this.input.terkunci;
    this.input.lepas(); this.input.aktif = false; peta ? this.menu.peta() : this.menu.jeda();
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
    this.npc(W.ibu, PLACES.ibu, 0);
    this.npc(W.warung, TEMPAT.warung, TEMPAT.warung.rot);
    this.npc(W.udin, PLACES.udin, 0.2);
    this.npc(W.siti, PLACES.siti, -2.2, 'masak');
    this.npc(W.toko, { x: 244, z: -51 }, 0);
    this.npc(W.pakrt, PLACES.pakRt, TEMPAT.pos.rot);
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
    const s = this.s, h = this.hud, add = (p: P2, r: number, label: () => string | null, use: () => void) => this.spots.push({ ...p, r, label, use });
    add(PLACES.ibu, 2, () => 'Ngobrol sama Ibu', () => this.talkIbu());
    add(PLACES.udin, 2, () => 'Ngobrol sama Udin', () => this.talkUdin());
    add(PLACES.siti, 1.8, () => (s.quest === Q.masak ? null : 'Ngobrol sama Siti'), () => this.talkSiti());
    add(PLACES.tungku, 2.4, () => (s.quest === Q.masak ? 'Mulai masak' : null), () => this.cook());
    add(PLACES.pakRt, 2, () => 'Sapa Pak RT', () => h.say([['Pak RT', 'Main yang jauh boleh, tapi magrib pulang, ya. Nanti ibumu teriak sekampung.']]));
    add({ x: -22, z: -40.8 }, 1.1, () => 'Tidur sampai besok', () => h.ask('Rumah', 'Tidur sampai besok pagi?', [{ text: 'Tidur', run: () => this.sleep('Zzz...') }, { text: 'Nanti dulu' }]));
    add(PLACES.warung, 2.6, () => (s.quest === Q.beliGaram ? `Beli garam (${rupiah(PRICE.garam)})` : 'Jajan di warung'), () => this.warung());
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

  private pay(n: number, ok: () => void) {
    if (this.s.money < n) { sfx.fail(); return this.hud.toast('Uang jajanmu kurang'); }
    this.s.money -= n; sfx.coin(); ok();
  }
  private earn(n: number) { this.s.money += n; sfx.win(); this.hud.toast(`+${rupiah(n)}`); }

  private talkIbu() {
    const s = this.s, h = this.hud;
    if (s.quest === Q.temuiIbu) h.say([['Ibu', 'Mumpung libur, tolong beliin garam di warung Bu Tini, ya.'], ['Ibu', 'Ini uangnya seribu. Jangan mampir main PS dulu!']], () => { s.quest = Q.beliGaram; this.earn(1000); });
    else if (s.quest === Q.antarGaram) h.say([['Ibu', 'Nah, pinter. Kembaliannya buat kamu.'], ['Ibu', 'Tadi Udin nyariin, katanya di lapangan. Magrib pulang, ya!']], () => { s.garam = false; s.quest = Q.temuiUdin; sfx.win(); });
    else if (s.quest === Q.beliGaram) h.say([['Ibu', 'Garamnya mana? Warungnya di pinggir jalan besar itu, lho.']]);
    else h.say([['Ibu', s.hour > 17 ? 'Udah sore, mandi dulu sana!' : 'Main boleh, asal magrib udah di rumah.']]);
  }
  private talkUdin() {
    const s = this.s, h = this.hud;
    if (s.quest === Q.temuiUdin) h.say([['Udin', 'Akhirnya datang juga! Adikku lagi jadi kiper di gawang timur.'], ['Udin', 'Kalau kamu bisa cetak 3 gol, hadiah lomba dari Pak RT buat kamu. Lari sambil tendang biar kencang!']], () => { s.goals = 0; s.quest = Q.cetakGol; this.ball.reset(); });
    else if (s.quest === Q.laporUdin) h.say([['Udin', 'Gila, jago juga kamu! Nih, hadiahnya dua ribu.'], ['Udin', 'Oh iya, Siti ngajak masak-masakan di kebun belakang rumahmu.']], () => { s.quest = Q.temuiSiti; this.earn(2000); });
    else if (s.quest === Q.pamer) h.say([['Udin', 'WAH! Mobil balap beneran?! Pinjem dong, sekali aja!'], ['Udin', 'Besok kita bikin lintasan di pos ronda. Kamu juaranya kampung ini!']], () => { s.quest = Q.selesai; sfx.win(); h.toast('Semua quest prototipe selesai!', 5); });
    else h.say([['Udin', s.quest === Q.cetakGol ? 'Gawang yang timur, yang ada kipernya. Yang barat itu gawang kita!' : 'Kapan-kapan main bola lagi, yuk.']]);
  }
  private talkSiti() {
    const s = this.s, h = this.hud;
    if (s.quest === Q.temuiSiti) h.say([['Siti', 'Tungkunya udah jadi, tapi belum ada yang dimasak.'], ['Siti', 'Cariin 2 ikan di kali sama 3 yuyu di sawah, ya. Yuyunya jangan dikejar lari, nanti kabur. Jalan pelan aja.']], () => { s.quest = Q.cariBahan; refresh(s); });
    else h.say([['Siti', s.quest === Q.cariBahan ? 'Ikan ada di kali sebelah timur. Yuyu ada di petak sawah yang nggak ada padinya.' : 'Kapan-kapan masak lagi, yuk!']]);
  }
  private cook() {
    const s = this.s, h = this.hud, steps = ['Nyalain api', 'Aduk pelan-pelan', 'Angkat sebelum gosong']; let good = 0;
    this.busyPose = 'masak';
    const next = (i: number) => h.timing(steps[i], 1.1 + i * 0.25, 0.26 - i * 0.03, (ok) => {
      if (ok) good++; ok ? sfx.coin() : sfx.fail();
      if (i < 2) return next(i + 1);
      this.busyPose = null; s.ikan -= NEED.ikan; s.kepiting -= NEED.kepiting; s.quest = Q.beliMainan; refresh(s);
      h.say([['Siti', good === 3 ? 'Enak banget! Kayak masakan restoran!' : good ? 'Lumayan! Agak gosong dikit, tapi enak.' : 'Gosong semua... tapi seru, sih.'], ['Siti', 'Tetangga pada beli, nih. Bagianmu tiga ribu.'], ['Siti', 'Di Mall Ceria ada mobil balap baru, lho. Ke kota bisa naik angkot atau sepeda.']], () => this.earn(3000));
    });
    next(0);
  }
  private warung() {
    const s = this.s, h = this.hud;
    if (s.quest === Q.beliGaram) {
      if (s.money < PRICE.garam) return h.say([['Bu Tini', 'Uangnya kurang, ya? Ya udah, bawa dulu garamnya. Nanti bilang ibumu.']], () => { s.garam = true; s.quest = Q.antarGaram; });
      return this.pay(PRICE.garam, () => h.say([['Bu Tini', 'Garam satu, ya. Salam buat ibumu!']], () => { s.garam = true; s.quest = Q.antarGaram; }));
    }
    const sell = s.ikan * PRICE.ikan + s.kepiting * PRICE.kepiting;
    h.ask('Bu Tini', 'Mau apa, Dek?', [
      { text: `Es lilin, lari lebih cepat (${rupiah(PRICE.esLilin)})`, run: () => this.pay(PRICE.esLilin, () => { this.player.boost = 60; h.toast('Segar!'); }) },
      ...(sell ? [{ text: `Jual semua tangkapan (${rupiah(sell)})`, run: () => { s.ikan = s.kepiting = 0; refresh(s); this.earn(sell); } }] : []),
      { text: 'Lihat-lihat aja' },
    ]);
  }
  private toyShop() {
    const s = this.s, h = this.hud;
    if (s.mainan) return h.say([['Mas Penjual', 'Mobil balapnya dirawat, ya. Baterainya jangan lupa dicopot.']]);
    h.ask('Mas Penjual', `Mobil balap 4WD, tinggal satu! ${rupiah(PRICE.mainan)} aja.`, [
      { text: `Beli (${rupiah(PRICE.mainan)})`, run: () => {
        if (s.money < PRICE.mainan) return h.say([['Mas Penjual', 'Uangnya belum cukup, Dek. Ikan sama yuyu laku dijual di warung, lho.']]);
        this.pay(PRICE.mainan, () => { s.mainan = true; if (s.quest === Q.beliMainan) s.quest = Q.pamer; sfx.win(); h.toast('Dapat mobil balap!'); });
      } }, { text: 'Lihat dulu' }]);
  }
  private fish() {
    sfx.splash();
    this.hud.timing('Tunggu ikannya lewat, lalu tangkap', 1.35, 0.2, (ok) => {
      sfx.splash();
      if (ok) { this.s.ikan++; refresh(this.s); sfx.coin(); this.hud.toast('Dapat ikan!'); } else this.hud.toast('Yah, lepas. Coba lagi!');
    });
  }
  private goal(east: boolean) {
    if (!east) { sfx.fail(); return this.hud.toast('Itu gawang sendiri!'); }
    sfx.win(); this.hud.toast('GOOOL!');
    if (this.s.quest === Q.cetakGol) { this.s.goals++; refresh(this.s); }
  }
  private sleep(text: string, fine = 0) {
    this.hud.fade(text, () => {
      const s = this.s; s.day++; s.hour = 6.5; s.money = Math.max(0, s.money - fine); this.warned = false; this.suara.lupakanJam();
      if (this.player.riding) this.player.toggleBike();
      this.player.parkBike(PLACES.sepeda.x, PLACES.sepeda.z, 1.2); this.player.teleport(PLACES.rumah.x, PLACES.rumah.z); this.player.yaw = 0;
      this.hud.toast(fine ? `Uang jajan dipotong ${rupiah(fine)}` : 'Selamat pagi!');
    });
  }

  step(dt: number) {
    const { s, hud, input, player: p } = this;
    if (this.dijeda) return;
    // layar yang sedang memudar tidak bisa dijeda, jadi permintaannya ditunggu
    if (hud.started && this.bisaJeda && !hud.busyFade && (this.mintaJeda || input.hit('jeda'))) return this.jeda();
    if (this.bisaJeda && this.aman && input.hit('peta')) return this.jeda(true);
    if (hud.started) this.lama += dt;
    this.t += dt;
    // tombol yang menutup dialog tidak boleh sekaligus memicu interaksi baru
    const wasBlocking = hud.blocking; hud.update(dt, input);
    const free = !wasBlocking && !hud.blocking;
    if (free) {
      s.hour += (dt * GAME_MIN_PER_SEC) / 60;
      if (s.hour > 17.75 && !this.warned) { this.warned = true; hud.toast('Bentar lagi magrib. Pulang, yuk!', 5); }
      if (s.hour > HOME_BY) this.sleep(Math.hypot(p.pos.x - PLACES.rumah.x, p.pos.z - PLACES.rumah.z) < 14 ? 'Udah malam. Waktunya tidur.' : 'Kamu dijemput Bapak naik motor. Diomelin sepanjang jalan.', Math.hypot(p.pos.x - PLACES.rumah.x, p.pos.z - PLACES.rumah.z) < 14 ? 0 : 500);
    }
    p.update(dt, free ? input : null, input.yaw);
    if (this.busyPose) p.char.update(dt, this.busyPose);
    this.honkT -= dt; const rem = this.traffic.update(dt, p.pos); if (rem && this.honkT < 0) { this.honkT = 2; sfx.honk(rem.pos, rem.motor); }
    resolveCircle(p.pos, 0.3);
    this.ball.update(dt, p); this.crabs.update(dt, p); this.fishes.update(dt, this.t, p); this.chickens.update(dt, p, this.t, s.hour); this.cats.update(dt, p, this.t); this.world.update(dt, this.camera.position);
    this.updateNpcs(dt);
    this.interact(free);
    const target = QUESTS[s.quest].at(s);
    this.marker.visible = !!target && hud.started;
    if (target) { this.marker.position.set(target.x, Math.max(0, terrainHeight(target.x, target.z)) + 2.5 + Math.sin(this.t * 3) * 0.14, target.z); this.marker.rotation.y = this.t * 1.6; }
    hud.status(s); hud.map(p.pos.x, p.pos.z, p.yaw, target, this.penanda);
    if (free && this.penanda && Math.hypot(this.penanda.x - p.pos.x, this.penanda.z - p.pos.z) < SAMPAI) { this.penanda = null; hud.toast('Sampai di penandamu'); }
    this.moveCamera(dt); this.sky.update(s.hour, p.pos); this.suara.update(dt, s.hour, p, input.yaw);
    input.endFrame();
    this.sejakSimpan += dt; if (this.aman && (this.sejakSimpan > SIMPAN_TIAP || this.tanda !== this.tandaKini())) this.simpanOtomatis();
  }

  private interact(free: boolean) {
    const p = this.player, { hud, input } = this;
    if (!free) return hud.prompt(null);
    let label: string | null = null, use: (() => void) | null = null, best = 1;
    if (p.riding) { label = 'Turun dari sepeda'; use = () => p.toggleBike(); best = 0.75; }
    else {
      const crab = this.crabs.near(p.pos);
      if (crab) { label = 'Tangkap yuyu'; best = 0; use = () => { this.crabs.take(crab); this.s.kepiting++; refresh(this.s); sfx.splash(); sfx.coin(); hud.toast('Dapat yuyu!'); }; }
      const b = this.player.bike.root.position, d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z) / 1.4;
      if (d < best) { best = d; label = 'Naik sepeda'; use = () => p.toggleBike(); }
    }
    for (const q of this.spots) {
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
    if (!this.hud.started) { // pemandangan judul
      const a = this.t * 0.03; c.position.set(-52 + Math.sin(a) * 6, 15, 36 + Math.cos(a) * 4); c.lookAt(-6, 2, -18); return;
    }
    if (input.held('putarKiri')) input.yaw += dt * 2; if (input.held('putarKanan')) input.yaw -= dt * 2;
    const want = input.dist + (this.player.riding ? 1.4 : 0), cy = Math.cos(input.pitch), sy = Math.sin(input.pitch);
    const dx = Math.sin(input.yaw) * cy, dz = Math.cos(input.yaw) * cy, ty = p.y + 1.15;
    let d = want;
    for (let q = 0.5; q <= want; q += 0.2) if (pointBlocked(p.x + dx * q, ty + sy * q, p.z + dz * q)) { d = Math.max(0.9, q - 0.3); break; }
    this.camDist = d < this.camDist ? d : this.camDist + (d - this.camDist) * Math.min(1, dt * 5);
    const x = p.x + dx * this.camDist, z = p.z + dz * this.camDist; let y = Math.max(ty + sy * this.camDist, Math.max(walkHeight(x, z), -0.1) + 0.3);
    if (Math.abs(p.x - MALL.x) < MALL.hw && Math.abs(p.z - MALL.z) < MALL.hd + 5) y = Math.min(y, 5);
    c.position.set(x, y, z); c.lookAt(p.x, ty, p.z);
    const fov = 52 + (this.player.riding ? Math.min(8, this.player.speed * 0.7) : 0); c.fov += (fov - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix();
  }
}
