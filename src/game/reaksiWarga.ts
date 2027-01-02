import type { Player } from '../actors/player';
import type { P2 } from '../world/layout';
import type { Npc } from './game';
import { lega } from './keseharian';
import type { Giliran, Sapaan } from './sapaan';
import type { GameState } from './state';
import { SITUASI } from './kalimat';
import { PANGGIL_FAREL, ber, suaraAsli, suaraWarga } from './suaraOrang';
import { watakDari, type Watak } from './warga';
import { kataKabar } from './kabar';
import { KATA_DENGAR, REAKSI, TERIMA_MAAF, bisaDuduk, catatMarah, ceritakan, isiPanggilan, jawabSapa, masihMarah, mintaMaaf, tanggapanTokoh, tegurKabar, type Condongnya, type Sebab, type Ucap } from './watak';

// Warga yang disapa, ditabrak, kena bola, atau diganggu: menanggapi menurut wataknya.
export interface DuniaReaksi {
  s: GameState; farel: Player; sapaan: Sapaan; /** Nama tetap orang ini, atau null kalau orang lewat. */ kunci(n: Npc): string | null;
  /** Tidak sedang adegan, misi, atau kegiatan. */ boleh(n: Npc): boolean; /** Disuruh pindah dari tempatnya. */ usir(n: Npc): void; berhenti(n: Npc): void; /** Warga lain yang bisa diceritai. */ lain(): string[];
}
/** Orang yang sama tidak menanggapi lagi selama ini (detik), dan jarak terdorongnya waktu jatuh (m). */
const JEDA = 7, TERDORONG = 0.6, LAMA_DORONG = 0.45, /** Disapa sebanyak ini dalam waktu sekian = mengganggu. */ KALI = 4, RENTANG = 40;
/** Lebih pelan dari ini hanya bersenggolan (m/detik). */ const LARI = 3.6;
export class ReaksiWarga {
  private T = 0; private jeda = new Map<string, number>(); private sapaKe = new Map<string, { hari: number; kali: number; lalu: number[] }>();
  private jatuhnya: { n: Npc; kunci: string; arah: number; t: number; geser: boolean; diam: boolean }[] = []; private sesudah: { n: Npc; kunci: string; pergi: boolean; cerita: boolean } | null = null;
  constructor(private d: DuniaReaksi) {}
  /** `polos` = kalimat yang rekamannya tidak dipilih menurut suara orangnya. */
  private giliran(n: Npc, kunci: string, u: Ucap[], polos: string[] = []): Giliran[] {
    const suara = suaraWarga(kunci, n.sapa), asli = suaraAsli(kunci, n.sapa), siapa = n.sapa ? 'Warga' : kunci;
    return u.map((q) => { const { teks, klip, mood } = isiPanggilan(q, PANGGIL_FAREL[suara]); return { siapa, teks: teks && !polos.includes(teks) ? ber(asli, teks) : teks, mood, klip: klip && n.duduk && !bisaDuduk(klip) ? 'angguk' : klip }; });
  }
  private bicara(n: Npc, kunci: string, g: Giliran[]) { this.d.sapaan.mulai({ [n.sapa ? 'Warga' : kunci]: n }, g, false); }

  // ---------- disapa ----------
  /** Tulisan tombolnya kalau orang ini sedang marah. */
  label(n: Npc): string | null { const k = this.d.kunci(n); return k && masihMarah(this.d.s, k) ? 'Minta maaf' : null; }
  /** Tanggapan sebelumnya dianggap selesai, supaya langkah mundurnya tidak terbawa. */
  private tuntas() { const n = this.sesudah?.n; if (n?.mundur) n.mundur = n.ke = n.laju = undefined; this.sesudah = null; }
  /** `dasar` = jawaban lama yang sudah punya rekaman, `farel` = sapaan Farel. */
  sapa(n: Npc, kunci: string, dasar: string, c: Condongnya, farel: Giliran | null) {
    this.tuntas(); const { s } = this.d, watak = watakDari(kunci) ?? 'tenang', maaf = SITUASI.maafWarga[n.sapa === 'bapak' ? 0 : n.sapa === 'ibu' ? 1 : 2];
    if (masihMarah(s, kunci)) { mintaMaaf(s, kunci); return this.bicara(n, kunci, [{ siapa: 'Farel', teks: maaf, klip: 'merendah', mood: 'sedih' }, ...this.giliran(n, kunci, [TERIMA_MAAF[watak]])]); }
    let q = this.sapaKe.get(kunci); if (!q || q.hari !== s.day) this.sapaKe.set(kunci, (q = { hari: s.day, kali: 0, lalu: [] })); q.lalu = [...q.lalu.filter((t) => this.T - t < RENTANG), this.T]; const ke = q.kali++, sapaan = farel ? [farel] : [];
    if (q.lalu.length >= KALI) { q.lalu = []; if (watak === 'pemarah') catatMarah(s, kunci); this.bicara(n, kunci, this.giliran(n, kunci, REAKSI[watak].ganggu)); this.sesudah = { n, kunci, pergi: watak === 'pendiam' || watak === 'pemarah', cerita: false }; return; }
    const kata = kataKabar(s, kunci, n.sapa);
    this.bicara(n, kunci, [...sapaan, ...this.giliran(n, kunci, tegurKabar(s, kunci) ? [{ teks: KATA_DENGAR, klip: 'telunjuk', mood: 'biasa' }] : kata ? [{ teks: kata, klip: n.sapa === 'ibu' ? 'bicaraC' : 'geleng', mood: n.sapa === 'ibu' ? 'senang' : 'biasa' }] : jawabSapa(watak, dasar, ke, c), [dasar, ...(kata ? [kata] : [])])]);
  }

  // ---------- kena sesuatu ----------
  /** Farel menabraknya sambil berlari. */
  senggol(n: Npc) {
    const { farel: f } = this.d; if (f.riding || f.speed < LARI) return; const l = Math.hypot(n.x - f.pos.x, n.z - f.pos.z) || 1; if ((Math.sin(f.yaw) * (n.x - f.pos.x) + Math.cos(f.yaw) * (n.z - f.pos.z)) / l > 0.4) this.tanggapi(n, 'tabrak');
  }
  /** Kena bola yang ditendang Farel. Anak di lapangan sudah biasa, kecuali kalau kencang sekali. */
  kenaBola(n: Npc, laju: number) { if (laju > (n.sapa === 'anak' ? 9 : 4)) this.tanggapi(n, 'bola'); }
  /** Ditabrak kendaraan: terdorong ke `arah` (radian di dunia), jatuh terduduk, bangun, lalu menanggapi. `diam` = dorongan dan kata-katanya sudah diurus yang memanggil (penabrak.ts). false = tidak bisa jatuh sekarang. */
  tabrak(n: Npc, arah: number, diam = false): boolean {
    const kunci = this.siap(n); if (!kunci || n.duduk || n.c.sedangJatuh) return false; this.jeda.set(kunci, this.T + JEDA + 3);
    if (this.d.sapaan.punya(n)) this.d.sapaan.tutup(); const geser = !!n.sapa && !n.ke; if (geser) this.d.berhenti(n); // rutenya dicari lagi dari tempat jatuhnya
    n.yaw = arah + Math.PI; n.c.usaiEkspresi(); n.c.jatuh(arah); this.jatuhnya.push({ n, kunci, arah, t: 0, geser: geser && !diam, diam }); return true;
  }
  /** Sedang jatuh atau baru bangun: orang lain jangan menggerakkannya. */
  tahan(n: Npc) { return this.jatuhnya.some((q) => q.n === n); }
  private siap(n: Npc): string | null { const k = n.pergi || n.tempel || n.dipegang || n.patuh ? null : this.d.kunci(n); return k && watakDari(k) && (this.jeda.get(k) ?? -1) < this.T && this.d.boleh(n) && !this.d.sapaan.berjual ? k : null; }
  private tanggapi(n: Npc, sebab: Sebab) { const kunci = this.siap(n); if (kunci && !n.c.sedangJatuh) this.ucapkan(n, kunci, sebab); }
  private ucapkan(n: Npc, kunci: string, sebab: Sebab) {
    this.tuntas(); const { s, farel: f } = this.d, watak = watakDari(kunci) as Watak, r = REAKSI[watak]; this.jeda.set(kunci, this.T + JEDA);
    if (n.sapa) catatMarah(s, kunci); this.bicara(n, kunci, this.giliran(n, kunci, ...tanggapanTokoh(kunci, watak, sebab)));
    this.sesudah = { n, kunci, pergi: !!r.lalu && !!n.sapa, cerita: watak === 'cerewet' && !!n.sapa };
    if (r.lalu === 'mundur' && n.sapa && !n.duduk && !n.ke) { // selangkah menjauh dari Farel, kalau di belakangnya kosong
      const x = n.x - f.pos.x, z = n.z - f.pos.z, l = Math.hypot(x, z) || 1, ke: P2 = { x: n.x + (x / l) * 0.8, z: n.z + (z / l) * 0.8 }; if (lega(n, ke)) { this.d.berhenti(n); n.yaw = Math.atan2(-x, -z); n.ke = ke; n.mundur = true; n.laju = 1.1; }
    }
  }
  /** Sebelum badan warga digerakkan. */
  update(dt: number) {
    this.T += dt;
    for (const q of this.jatuhnya) {
      const { n } = q; if (q.geser && q.t < LAMA_DORONG) { const l = (TERDORONG / LAMA_DORONG) * Math.min(dt, LAMA_DORONG - q.t), ke = { x: n.x + Math.sin(q.arah) * l, z: n.z + Math.cos(q.arah) * l }; if (lega(n, ke)) { n.x = ke.x; n.z = ke.z; } }
      q.t += dt; // kalau badannya tidak digambar, jatuhnya tidak berjalan: selesaikan saja
      if (q.t > 4) n.c.jatuhU = 1;
    }
    const usai = this.jatuhnya.filter((q) => !q.n.c.sedangJatuh); if (usai.length) { this.jatuhnya = this.jatuhnya.filter((q) => q.n.c.sedangJatuh); for (const q of usai) if (!q.diam && !q.n.pergi && this.d.boleh(q.n)) this.ucapkan(q.n, q.kunci, 'jatuh'); }
    const a = this.sesudah; if (!a) return; if (a.n.mundur && !a.n.ke) { a.n.mundur = undefined; a.n.laju = undefined; } if (this.d.sapaan.punya(a.n)) return;
    this.tuntas(); if (a.pergi) this.d.usir(a.n); if (a.cerita) ceritakan(this.d.s, a.kunci, this.d.lain());
  }
}
