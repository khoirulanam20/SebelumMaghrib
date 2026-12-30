import * as THREE from 'three';
import { Input } from '../core/input';
import { sfx } from '../core/audio';
import { buildWorld } from '../world/world';
import { pointBlocked, resolveCircle } from '../world/collision';
import { FISHING, MALL, PLACES, walkHeight, terrainHeight, type P2 } from '../world/layout';
import { Player, wrap } from '../actors/player';
import { Character, part, type Look, type Pose } from '../actors/character';
import { Traffic } from '../actors/vehicles';
import { Hud } from '../ui/hud';
import { Ball, Chickens, Crabs, Fishes } from './activities';
import { Sky } from './sky';
import { HOME_BY, NEED, PRICE, Q, QUESTS, newState, refresh, rupiah } from './state';

interface Spot { x: number; z: number; r: number; label: () => string | null; use: () => void }
interface Npc { c: Character; x: number; z: number; yaw: number; pose: Pose; path?: P2[]; i: number; wait: number }
const GAME_MIN_PER_SEC = 1;

export class Game {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 1, 0.12, 1400);
  s = newState(); input: Input; hud: Hud; player: Player; world; sky: Sky; ball: Ball; crabs: Crabs; fishes: Fishes; chickens: Chickens; traffic: Traffic;
  private npcs: Npc[] = []; private spots: Spot[] = []; private t = 0; private camDist = 5; private marker = new THREE.Group(); private honkT = 0; private warned = false; private busyPose: Pose | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.input = new Input(canvas); this.input.yaw = 0.5;
    this.world = buildWorld(this.scene); this.sky = new Sky(this.scene, this.world);
    this.player = new Player(this.scene);
    this.traffic = new Traffic(this.scene); this.crabs = new Crabs(this.scene); this.fishes = new Fishes(this.scene);
    this.chickens = new Chickens(this.scene, [[-30, -34.5], [2, -56], [20, -38], [-66, -34]]);
    this.ball = new Ball(this.scene, (east) => this.goal(east));
    this.hud = new Hud(() => this.hud.toast('Temui Ibu di depan rumah', 3.5));
    const cone = part(this.marker, new THREE.ConeGeometry(0.28, 0.5, 4), 0xf7c93e, 0, 0, 0); cone.rotation.x = Math.PI; cone.castShadow = false; this.scene.add(this.marker);
    this.setupNpcs(); this.setupSpots();
  }

  private npc(look: Look, at: P2, yaw: number, pose: Pose = 'diam', path?: P2[]) {
    const n: Npc = { c: new Character(look), x: at.x, z: at.z, yaw, pose, path, i: 0, wait: 0 };
    this.scene.add(n.c.root); this.npcs.push(n); return n;
  }
  private setupNpcs() {
    const sk = [0xc98a5c, 0xe0a877, 0xb97a4e];
    this.npc({ skin: sk[1], hair: 0x2c1d1c, shirt: 0xe88fa8, pants: 0x9b4f7c, style: 'kerudung', skirt: true, adult: true }, PLACES.ibu, 0);
    this.npc({ skin: sk[0], hair: 0x2c1d1c, shirt: 0xf49b42, pants: 0x4f7f77, style: 'bob', skirt: true, adult: true }, { x: -5, z: -12 }, 0);
    this.npc({ skin: sk[2], hair: 0x1f1716, shirt: 0xe0382f, pants: 0xf4f4f4, style: 'cepak' }, PLACES.udin, 0.2);
    this.npc({ skin: sk[1], hair: 0x33201c, shirt: 0xb58be0, pants: 0xe9698a, style: 'kuncir', skirt: true }, PLACES.siti, -2.2, 'masak');
    this.npc({ skin: sk[0], hair: 0x2c1d1c, shirt: 0x2466ab, pants: 0x333a55, style: 'topi', adult: true }, { x: 244, z: -51 }, 0);
    this.npc({ skin: sk[2], hair: 0x8d8d92, shirt: 0xf7f0dc, pants: 0x6b4c3a, style: 'cepak', adult: true }, { x: -31, z: 5.6 }, 2.8);
    this.npc({ skin: sk[1], hair: 0x2c1d1c, shirt: 0x58b368, pants: 0x33456f, style: 'pendek' }, { x: -20, z: -6.9 }, 0.3);
    const walk = (look: Look, path: P2[]) => this.npc(look, path[0], 0, 'jalan', path);
    walk({ skin: sk[0], hair: 0x2c1d1c, shirt: 0x7fa7e0, pants: 0x4a4a55, style: 'pendek', adult: true }, [{ x: -70, z: -33.4 }, { x: 40, z: -33.4 }]);
    walk({ skin: sk[1], hair: 0x2c1d1c, shirt: 0x5bb8a5, pants: 0x35707a, style: 'kerudung', skirt: true, adult: true }, [{ x: 10.8, z: -56 }, { x: 10.8, z: -35 }, { x: -39, z: -35 }, { x: -39, z: -8 }]);
    walk({ skin: sk[2], hair: 0x2c1d1c, shirt: 0xf4c542, pants: 0xc0392b, style: 'topi' }, [{ x: -50, z: 38 }, { x: -44, z: 60 }, { x: -30, z: 64 }]);
    walk({ skin: sk[0], hair: 0x2c1d1c, shirt: 0xffffff, pants: 0x39405c, style: 'pendek', adult: true }, [{ x: 210, z: -5.2 }, { x: 292, z: -5.2 }]);
    walk({ skin: sk[1], hair: 0x5b3422, shirt: 0xf07aa2, pants: 0x4b5a9b, style: 'bob', skirt: true, adult: true }, [{ x: 262, z: -16 }, { x: 256, z: -32 }, { x: 272, z: -48 }, { x: 276, z: -28 }]);
  }

  private setupSpots() {
    const s = this.s, h = this.hud, add = (p: P2, r: number, label: () => string | null, use: () => void) => this.spots.push({ ...p, r, label, use });
    add(PLACES.ibu, 2, () => 'Ngobrol sama Ibu', () => this.talkIbu());
    add(PLACES.udin, 2, () => 'Ngobrol sama Udin', () => this.talkUdin());
    add(PLACES.siti, 1.8, () => (s.quest === Q.masak ? null : 'Ngobrol sama Siti'), () => this.talkSiti());
    add(PLACES.tungku, 2.4, () => (s.quest === Q.masak ? 'Mulai masak' : null), () => this.cook());
    add({ x: -31, z: 5.6 }, 2, () => 'Sapa Pak RT', () => h.say([['Pak RT', 'Main yang jauh boleh, tapi magrib pulang, ya. Nanti ibumu teriak sekampung.']]));
    add({ x: -22, z: -40.8 }, 1.1, () => 'Tidur sampai besok', () => h.ask('Rumah', 'Tidur sampai besok pagi?', [{ text: 'Tidur', run: () => this.sleep('Zzz...') }, { text: 'Nanti dulu' }]));
    add(PLACES.warung, 2.6, () => (s.quest === Q.beliGaram ? `Beli garam (${rupiah(PRICE.garam)})` : 'Jajan di warung'), () => this.warung());
    add(PLACES.rental, 1.9, () => `Main PS 30 menit (${rupiah(PRICE.ps)})`, () => this.pay(PRICE.ps, () => h.fade('Main PS... satu ronde lagi... satu ronde lagi...', () => { s.hour += 0.5; h.toast('Menang 3-2 lawan anak gang sebelah!'); })));
    for (const f of FISHING) add(f, 3, () => 'Nangkep ikan', () => this.fish());
    const ride = (to: P2, name: string) => () => {
      if (this.player.riding) return h.toast('Turun dulu dari sepeda');
      h.ask('Kenek Angkot', `${name}, ${name}! ${rupiah(PRICE.angkot)} aja, Dek!`, [{ text: `Naik (${rupiah(PRICE.angkot)})`, run: () => this.pay(PRICE.angkot, () => h.fade(`Naik angkot ke ${name}...`, () => { s.hour += 0.25; this.player.teleport(to.x, to.z); this.input.yaw = to.x > 100 ? 0 : Math.PI; })) }, { text: 'Nggak jadi' }]);
    };
    add(PLACES.halteKampung, 2.4, () => 'Naik angkot ke kota', ride({ x: PLACES.halteKota.x, z: -5 }, 'Kota'));
    add(PLACES.halteKota, 2.4, () => 'Naik angkot ke kampung', ride({ x: PLACES.halteKampung.x, z: 4.4 }, 'Kampung'));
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
    if (s.quest === Q.temuiSiti) h.say([['Siti', 'Tungkunya udah jadi, tapi belum ada yang dimasak.'], ['Siti', 'Cariin 2 ikan di kali sama 3 kepiting di sawah, ya. Kepitingnya jangan dikejar lari, nanti kabur. Jalan pelan aja.']], () => { s.quest = Q.cariBahan; refresh(s); });
    else h.say([['Siti', s.quest === Q.cariBahan ? 'Ikan ada di kali sebelah timur. Kepiting ada di petak sawah yang nggak ada padinya.' : 'Kapan-kapan masak lagi, yuk!']]);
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
        if (s.money < PRICE.mainan) return h.say([['Mas Penjual', 'Uangnya belum cukup, Dek. Ikan sama kepiting laku dijual di warung, lho.']]);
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
      const s = this.s; s.day++; s.hour = 6.5; s.money = Math.max(0, s.money - fine); this.warned = false;
      if (this.player.riding) this.player.toggleBike();
      this.player.parkBike(PLACES.sepeda.x, PLACES.sepeda.z, 1.2); this.player.teleport(PLACES.rumah.x, PLACES.rumah.z); this.player.yaw = 0;
      this.hud.toast(fine ? `Uang jajan dipotong ${rupiah(fine)}` : 'Selamat pagi!');
    });
  }

  step(dt: number) {
    const { s, hud, input, player: p } = this;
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
    this.honkT -= dt; if (this.traffic.update(dt, p.pos) && this.honkT < 0) { this.honkT = 2; sfx.honk(); }
    resolveCircle(p.pos, 0.3);
    this.ball.update(dt, p); this.crabs.update(dt, p); this.fishes.update(dt, this.t); this.chickens.update(dt, p, this.t); this.world.update(dt, this.camera.position);
    this.updateNpcs(dt);
    this.interact(free);
    const target = QUESTS[s.quest].at(s);
    this.marker.visible = !!target && hud.started;
    if (target) { this.marker.position.set(target.x, Math.max(0, terrainHeight(target.x, target.z)) + 2.5 + Math.sin(this.t * 3) * 0.14, target.z); this.marker.rotation.y = this.t * 1.6; }
    hud.status(s); hud.map(p.pos.x, p.pos.z, p.yaw, target);
    this.moveCamera(dt); this.sky.update(s.hour, p.pos);
    input.endFrame();
  }

  private interact(free: boolean) {
    const p = this.player, { hud, input } = this;
    if (!free) return hud.prompt(null);
    let label: string | null = null, use: (() => void) | null = null, best = 1;
    if (p.riding) { label = 'Turun dari sepeda'; use = () => p.toggleBike(); best = 0.75; }
    else {
      const crab = this.crabs.near(p.pos);
      if (crab) { label = 'Tangkap kepiting'; best = 0; use = () => { this.crabs.take(crab); this.s.kepiting++; refresh(this.s); sfx.splash(); sfx.coin(); hud.toast('Dapat kepiting!'); }; }
      const b = this.player.bike.root.position, d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z) / 1.4;
      if (d < best) { best = d; label = 'Naik sepeda'; use = () => p.toggleBike(); }
    }
    for (const q of this.spots) {
      const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z) / q.r; if (d >= best) continue;
      const l = q.label(); if (l) { best = d; label = l; use = q.use; }
    }
    hud.prompt(label);
    if (use && input.hit('KeyE')) { hud.prompt(null); use(); }
  }

  private updateNpcs(dt: number) {
    const p = this.player.pos;
    for (const n of this.npcs) {
      n.c.root.visible = Math.hypot(n.x - this.camera.position.x, n.z - this.camera.position.z) < 60;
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
      r.visible = d < 110; if (r.visible) n.c.update(dt, pose, 1.4);
      if (d < 0.5 && d > 0.01) { p.x += (dx / d) * (0.5 - d); p.z += (dz / d) * (0.5 - d); }
    }
  }

  private moveCamera(dt: number) {
    const p = this.player.pos, { input } = this, c = this.camera;
    if (!this.hud.started) { // pemandangan judul
      const a = this.t * 0.03; c.position.set(-52 + Math.sin(a) * 6, 15, 36 + Math.cos(a) * 4); c.lookAt(-6, 2, -18); return;
    }
    if (input.held('KeyQ')) input.yaw += dt * 2; if (input.held('KeyR')) input.yaw -= dt * 2;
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
