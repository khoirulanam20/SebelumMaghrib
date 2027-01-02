import * as THREE from 'three';
import { LapisNoda } from '../actors/noda';
import type { Player } from '../actors/player';
import { terik } from '../core/bunyiAturan';
import { cuaca } from '../core/cuaca';
import { BASAH, KILAU } from '../render/air';
import { hemat } from '../render/kualitas';
import { permukaan, walkHeight } from '../world/layout';
import { kuatAngin } from '../world/tumbuhan';
import { injakRumput } from '../world/world';
import type { Npc } from './game';
import { TATAP, TOLEH_BEL, kibar, nodai, pilihTatap, putarKepala, rebah, silau, type Menarik, type Noda } from './imersiAturan';
import { Pemeran } from './pemeran';
import { Sepak } from './sepak';
import type { GameState } from './state';

/**
 * Hal-hal kecil di badan Farel dan di sekitarnya (docs/PLAN-IMERSI.md): kaki berlumpur dan baju basah, rumput yang rebah, benda yang tertendang,
 * angin sebelum hujan, warga yang menoleh mendengar bel, Farel yang menoleh ke orang dan hewan, dan tangannya yang menaungi mata.
 * Semua hanya berjalan saat bebas bermain. Begitu adegan mulai, kepala dan tangannya dilepas pelan-pelan (tidak tersentak), dan noda di bajunya disurutkan.
 */
export interface DuniaImersi {
  scene: THREE.Scene; player: Player; s: GameState; mata: THREE.Vector3; orang(): readonly Npc[]; /** Letak ayam dan kucing. */ hewan(): readonly THREE.Vector3[]; /** Arah ke matahari dari Farel (rad, seperti yaw). */ matahari(): number;
  /** Farel di dalam rumah. */ dalam(): boolean; /** Adegan sedang berjalan atau layarnya sedang gelap. */ adegan(): boolean; /** Tangannya sedang memegang sesuatu. */ memegang(): boolean; /** Warga yang baru mendengar bel, dengan sisa waktu menolehnya. */ bel: ReadonlyMap<Npc, number>;
}
const SILAU = { tunggu: 0.7, lama: 3.6, jeda: 16, pudar: 0.6 };

export class Imersi {
  private noda: Noda = { kotor: 0, bawah: 0, atas: 0 }; private tampak: Noda = { kotor: 0, bawah: 0, atas: 0 }; private lapis: LapisNoda; private hari = -1; private tNoda = 0; private tampil = 1; private di: ReturnType<typeof permukaan> = 'tanah';
  private sepak: Sepak; private rebahnya = 0;
  private calon: Menarik[] = []; private tCari = 0; private tatap: Menarik | null = null; private tTatap = 0; private jeda = 0; private sudut = 0; private tunduk = 0;
  private m: Pemeran; private silauT = 0; private silauKe = 0; private surut = 0; private sejakSilau = 99;
  constructor(private d: DuniaImersi) { this.lapis = new LapisNoda(d.player.char.root); this.sepak = new Sepak(d.scene); this.m = new Pemeran('Farel', d.player.char, null); }
  /** Bayangan benda kecil yang bisa tertendang. */ tapak() { return this.sepak.tapak(this.d.mata); }
  /** Kadar noda sekarang, untuk diperiksa. */ get kadar(): Readonly<Noda> { return this.noda; }
  /** Sedang menaungi mata: badannya dipakai di sini. */ get menaungi() { return this.silauKe > 0 || this.surut > 0; }

  /** Dipanggil sesudah semua badan digerakkan. `bebas` = Farel digerakkan pemain; `luwes` = badannya tidak dipakai obrolan, adegan, makan, sepeda, atau gerakan lain. */
  update(dt: number, bebas: boolean, luwes: boolean) {
    const { d } = this, p = d.player, dalam = d.dalam(), adegan = d.adegan();
    // ---------- angin, rumput, dan benda yang tertendang ----------
    kuatAngin.value = kibar(cuaca.angin).lebar - 1; this.rebahnya += (rebah(p.speed, p.grounded && !dalam && !p.riding) - this.rebahnya) * Math.min(1, dt * 6); injakRumput(p.pos.x, p.pos.z, this.rebahnya);
    this.sepak.update(dt, p, d.mata, bebas && !adegan, dalam, d.orang());
    // ---------- kaki berlumpur dan baju basah ----------
    if (d.s.day !== this.hari) { this.hari = d.s.day; this.noda = { kotor: 0, bawah: 0, atas: 0 }; } // bangun pagi: sudah mandi dan ganti baju
    if (bebas && (this.tNoda += dt) >= 0.2) {
      const h = walkHeight(p.pos.x, p.pos.z), diAir = h < -0.1 && p.pos.y < h + 0.3; this.di = permukaan(p.pos.x, p.pos.z);
      this.noda = nodai(this.noda, this.tNoda, { di: this.di, laju: p.riding ? 0 : p.speed, dalam: diAir ? Math.max(0, -p.pos.y - 0.1) : 0, hujan: cuaca.hujan, teduh: dalam, terik: terik(d.s.hour), lembap: BASAH.value }); this.tNoda = 0;
    }
    this.tampil += ((adegan ? 0 : 1) - this.tampil) * Math.min(1, dt * 3); const k = this.tampil > 0.995 ? 1 : this.tampil < 0.005 ? 0 : this.tampil, t = this.tampak; t.kotor = this.noda.kotor * k; t.bawah = this.noda.bawah * k; t.atas = this.noda.atas * k; this.lapis.atur(t, dt);
    // ---------- warga menoleh mendengar bel ----------
    for (const [n, sisa] of d.bel) {
      const r = n.c.root, dx = p.pos.x - n.x, dz = p.pos.z - n.z; if (n.pergi || !r.visible || adegan || Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
      n.c.toleh(putarKepala(dx, dz, r.rotation.y) * Math.min(1, (TOLEH_BEL.lama - sisa) / 0.25, sisa / 0.5));
    }
    // ---------- Farel menoleh dan menaungi mata ----------
    const boleh = luwes && !adegan && !dalam && hemat.tingkat !== 'irit'; this.toleh(dt, boleh && !this.menaungi); this.naungi(dt, boleh && !d.memegang());
  }

  private toleh(dt: number, boleh: boolean) {
    const { d } = this, p = d.player, yaw = p.char.root.rotation.y; let ke = 0, turun = 0;
    if (boleh) {
      if ((this.tCari -= dt) <= 0) { // empat kali sedetik cukup: yang dicari tidak ke mana-mana
        this.tCari = 0.25; let n = 0; const isi = (x: number, z: number, orang: boolean) => { const c = (this.calon[n] ??= { x: 0, z: 0, orang: false }); c.x = x; c.z = z; c.orang = orang; n++; };
        for (const o of d.orang()) if (!o.pergi && o.c.root.visible && Math.abs(o.x - p.pos.x) < TATAP.jauh && Math.abs(o.z - p.pos.z) < TATAP.jauh) isi(o.x, o.z, true);
        for (const q of d.hewan()) if (Math.abs(q.x - p.pos.x) < TATAP.jauh && Math.abs(q.z - p.pos.z) < TATAP.jauh) isi(q.x, q.z, false);
        this.calon.length = n; const lalu = this.tatap, kini = lalu ? this.calon.findIndex((c) => Math.abs(c.x - lalu.x) < 1.2 && Math.abs(c.z - lalu.z) < 1.2) : -1; // orangnya sudah bergeser sedikit: tetap orang yang sama
        const i = this.jeda > 0 ? -1 : pilihTatap(this.calon, p.pos.x, p.pos.z, yaw, kini); this.tatap = i < 0 ? null : { ...this.calon[i] }; if (i >= 0 && (i !== kini || !lalu)) this.tTatap = lalu && i !== kini ? Math.min(this.tTatap, TATAP.lama - 1.2) : 0;
      }
      this.jeda -= dt; const c = this.tatap;
      if (c) { // sebentar saja, lalu matanya kembali ke jalan
        if ((this.tTatap += dt) > TATAP.lama) { this.tatap = null; this.jeda = TATAP.jeda; } else { const dx = c.x - p.pos.x, dz = c.z - p.pos.z; ke = putarKepala(dx, dz, yaw, TATAP.maks) * (p.berlari ? 0.6 : 1); turun = c.orang ? -0.04 : Math.min(0.45, Math.atan2(0.95, Math.hypot(dx, dz))); }
      }
    } else { this.tatap = null; this.tCari = 0; }
    const laju = Math.min(1, dt * 5); this.sudut += (ke - this.sudut) * laju; this.tunduk += (turun - this.tunduk) * laju;
    if (Math.abs(this.sudut) > 0.004 || Math.abs(this.tunduk) > 0.004) p.char.toleh(this.sudut, this.tunduk); else this.sudut = this.tunduk = 0;
  }

  private henti() { if (this.silauKe) { this.silauKe = 0; this.surut = SILAU.pudar; this.m.main(null); this.d.player.char.usaiEkspresi(); } }
  private naungi(dt: number, boleh: boolean) {
    const { d, m } = this, p = d.player; this.sejakSilau += dt;
    if (!boleh) { this.henti(); this.surut = 0; this.silauT = 0; return; }
    const kena = !p.berlari && p.grounded && silau(d.s.hour, p.char.root.rotation.y, d.matahari(), 1 - KILAU.value);
    if (!this.silauKe) { this.silauT = kena ? this.silauT + dt : 0; if (this.silauT > SILAU.tunggu && this.sejakSilau > SILAU.jeda) { this.silauKe = 1; this.silauT = 0; m.mood = 'biasa'; m.main('silau'); } }
    else if ((this.silauT += dt) > SILAU.lama || !kena) { this.henti(); this.sejakSilau = 0; this.silauT = 0; }
    if (!this.silauKe && (this.surut -= dt) <= 0) return;
    m.update(dt, -1, (_, v) => v, !!this.silauKe, p.pos, p.speed > 0.4);
  }
}
