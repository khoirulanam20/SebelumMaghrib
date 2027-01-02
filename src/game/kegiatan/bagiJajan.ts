import * as THREE from 'three';
import type { NamaKlip } from '../../actors/gerak';
import { sfx } from '../../core/audio';
import { buangSantapan, gerakMakan, pindahKe, type Santapan } from '../jajan';
import { Berdua, Oper, mulus, type Siapa } from './berdua';
import type { Buat, Orang } from './jenis';

// Satu jajan untuk berdua: disodorkan, pindah ke tangan temannya, digigit bagiannya, lalu dikembalikan dan dihabiskan Farel. Atau sebaliknya, temannya yang memberi.
export interface IsiBagi {
  orang: Orang & { duduk?: number }; nama: string; m: Santapan; /** Jajannya sekarang di mana. */ dari: 'tangan' | 'tas' | 'dia'; /** Gigitan untuk temannya. */ porsi: (sisa: number) => number;
  kata: { farel: string | null; mau: string | null; habis: string | null }; klip?: { mau?: NamaKlip; habis?: NamaKlip };
  /** Farel menghabiskan gigitannya dulu. true = tangannya sudah turun. */ tahan: (m: Santapan, dt: number) => boolean; /** Jajannya kembali ke tangan Farel. */ lanjut: (m: Santapan) => void; /** Temannya selesai makan bagiannya. */ dimakan: () => void;
}
/** Lama tangan turun dari mulut, mengambil dari belakang badan, dan letak bendanya dirapikan di tangan (detik). */
const TURUN = 0.4, AMBIL = [0.5, 0.25, 0.3] as const, RAPI = 0.35, V = new THREE.Vector3();
type Tahap = 'habiskan' | 'turun' | 'ambil' | 'tawar' | 'bicara' | 'jawab' | 'oper' | 'makan' | 'kata' | 'kembali' | 'tutup';

export const bagiJajan = (o: IsiBagi): Buat => (d, usai) => {
  const { m } = o, { b } = m, wadah = b.suap !== null, sisi = wadah ? 'L' : 'R', p = d.player, k = new Berdua(d, o.orang, o.nama, sisi, sisi), g = new THREE.Group(), awal: Siapa = o.dari === 'dia' ? 'dia' : 'Farel'; d.scene.add(g);
  let tahap: Tahap = o.dari === 'tangan' ? 'habiskan' : 'ambil', t = 0, yaw: number | null = null, rapi = 1, selesai = false, sudah = false; const asal = [b.kanan, b.kiri].map(() => [new THREE.Vector3(), new THREE.Quaternion()] as const);
  const letak = [[new THREE.Vector3(...(wadah ? [0.078, 0.15, 0.05] : [0, 0, 0])), new THREE.Quaternion().setFromEuler(wadah ? new THREE.Euler(0, Math.PI / 2, 2.39, 'ZYX') : new THREE.Euler(0.18, 0, 0))], [new THREE.Vector3(), new THREE.Quaternion()]] as const;
  const ke = (q: Tahap) => { tahap = q; t = 0; };
  /** Bendanya dipegang satu tangan orang ini, tanpa meloncat dari letaknya tadi. */
  const rangkai = (s: Siapa) => {
    const r = k.badan(s).rig; r.suapan = null; g.scale.setScalar(1); k.telapak(s, g.position); yaw = g.rotation.y = r.root.rotation.y; g.updateMatrixWorld(true); [b.kanan, b.kiri].forEach((q, i) => { g.attach(q); asal[i][0].copy(q.position); asal[i][1].copy(q.quaternion); }); rapi = 0; if (b.suap) b.suap.visible = false;
    m.awal += m.telan; m.telan = 0; m.porsi = undefined; b.gigit.forEach((q, i) => { q.visible = i >= m.awal; });
  };
  const taruh = (v: THREE.Vector3, y: number, _: Siapa, dt = 1 / 60) => { yaw ??= y; yaw += Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)) * Math.min(1, dt * 7); g.position.copy(v); g.rotation.y = yaw; };
  const oper = new Oper(k, awal, taruh), belakang = (s: Siapa) => (v: THREE.Vector3) => k.badan(s).rig.root.localToWorld(v.set((k.tangan(s) === 'R' ? -1 : 1) * 0.17, 0.62, -0.2)), sodor = (v: THREE.Vector3) => { k.badan(awal).rig.root.localToWorld(v.set((k.tangan(awal) === 'R' ? -1 : 1) * 0.12, 0.72, 0.28)); return v.lerp(k.tengah(V), 0.35); };
  const dada = (v: THREE.Vector3) => k.dia.rig.root.localToWorld(v.set((sisi === 'R' ? -1 : 1) * 0.1, 0.62, 0.27));
  const susun = (dt: number) => { if (rapi >= 1) return; rapi = Math.min(1, rapi + dt / RAPI); const w = mulus(rapi); [b.kanan, b.kiri].forEach((q, i) => { q.position.lerpVectors(asal[i][0], letak[i][0], w); q.quaternion.slerpQuaternions(asal[i][1], letak[i][1], w); q.scale.setScalar(1); }); };
  if (o.dari !== 'tangan') { [b.kanan, b.kiri].forEach((q, i) => { g.add(q); q.position.copy(letak[i][0]); q.quaternion.copy(letak[i][1]); }); if (b.suap) b.suap.visible = false; b.gigit.forEach((q, i) => { q.visible = i >= m.awal; }); g.visible = false; }
  const kembalikan = () => { if (sudah) return; sudah = true; if (b.kanan.parent === g || b.kanan.parent === k.dia.rig.root) { m.awal += m.telan; m.telan = 0; } o.lanjut(m); };
  const mulut = () => { const v = tahap === 'makan'; k.aku.mood = k.dia.mood = 'senang'; return v; };
  return {
    bebas: false,
    update(dt) { k.update(dt); },
    akhir(dt) {
      k.akhir(dt); t += dt; susun(dt); const makan = mulut(), pegang = () => { if (b.kanan.parent !== g) return; k.telapak(oper.di, V); k.badan(oper.di).rig.genggam(k.tangan(oper.di), 0.85); taruh(V, k.badan(oper.di).rig.root.rotation.y, oper.di, dt); };
      if (tahap === 'habiskan') { if (o.tahan(m, dt)) ke('turun'); }
      else if (tahap === 'turun') { gerakMakan(p.char, m, 1 - mulus(t / TURUN)); if (t >= TURUN) { rangkai('Farel'); ke('tawar'); } }
      else if (tahap === 'ambil') {
        const [a, c, e] = AMBIL; k.raih(awal, t < a + c ? belakang(awal) : sodor); g.visible = t > a; g.scale.setScalar(Math.max(0.02, mulus((t - a) / c))); pegang(); if (t > a && t - dt <= a) sfx.blip(); if (t > a + c + e) { g.scale.setScalar(1); ke('tawar'); }
      } else if (tahap === 'tawar') { k.raih(awal, sodor); pegang(); if (k.sampai && t > 0.25) { if (awal === 'Farel') k.ucap('Farel', o.kata.farel); else k.ucap('dia', o.kata.mau, o.klip?.mau ?? null); ke('bicara'); } }
      else if (tahap === 'bicara') { k.raih(awal, sodor); pegang(); if (!k.bicara && t > 0.3) { if (awal === 'Farel') { k.ucap('dia', o.kata.mau, o.kata.mau ? (o.klip?.mau ?? null) : 'angguk'); ke('jawab'); } else { oper.mulai(); ke('oper'); } } }
      else if (tahap === 'jawab') { k.raih(awal, sodor); pegang(); if (!k.bicara && t > 0.7) { oper.mulai(); ke('oper'); } }
      else if (tahap === 'oper') { if (oper.akhir(dt)) { if (oper.di === 'Farel') ke('tutup'); else { const sisa = b.gigit.length - m.awal; pindahKe(k.dia.rig, m, o.porsi(sisa)); ke('makan'); } } }
      else if (makan) { m.t += dt * 1.15; const r = gerakMakan(k.dia.rig, m); m.telan = r.habis; if (r.selesai) { rangkai('dia'); o.dimakan(); k.ucap('dia', o.kata.habis, o.kata.habis ? (o.klip?.habis ?? null) : 'angguk'); ke('kata'); } }
      else if (tahap === 'kata') { k.raih('dia', dada); pegang(); if (!k.bicara && t > 0.6) { oper.mulai(); ke('kembali'); } }
      else if (tahap === 'kembali') { if (oper.akhir(dt)) ke('tutup'); }
      else if (!selesai) { selesai = true; pegang(); usai('selesai'); }
    },
    tutup() { if (tahap === 'ambil' || (o.dari === 'dia' && oper.di === 'dia')) { if (o.dari === 'tas') kembalikan(); else buangSantapan(m); } else kembalikan(); g.removeFromParent(); k.tutup(); p.char.mood = 'senang'; },
  };
};
