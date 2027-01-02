import * as THREE from 'three';
import { N, PANJANG } from '../../actors/gerak';
import { wrap } from '../../actors/player';
import { sfx } from '../../core/audio';
import { MELATI, padaJalan, walkHeight, type P2 } from '../../world/layout';
import { Kilau, kepingGambar } from '../bendaKeping';
import { DAFA_CARI, KEPING, type KepingJatuh } from '../kepingAturan';
import { aduTazos } from './aduTazos';
import type { Buat, Orang } from './jenis';

// Mencari keping gambar Dafa: satu di pinggir gang, satu terselip di tepi penutup selokan, satu dibawa ayam. Dafa ikut mencari di dekatnya.
type Ikut = Orang & { gerak?: { pose: 'jalan' | 'lari' | 'diam'; laju: number } };
/** Jarak memungut (m), lama menarik yang terselip (detik), dan berapa kali ayamnya harus dikejar sampai kepingnya lepas. */
const JANGKAU = 1.25, TARIK = 2.4, KEJAR = 3, DEKAT_AYAM = 1.9, PERGI = 34, MALAM = 17;
/** Lama memungut: turun, tergenggam, diangkat ke depan mata, lalu masuk saku. */
const T = { genggam: 0.5, angkat: 1.1, saku: 1.75, selesai: 2.1 };
const halus = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const cariKeping: Buat = (d, usai) => {
  const { player: p, hud, s, chickens } = d, bagian = s.misi.kepingHilang as KepingJatuh, { di, id } = KEPING[bagian], keping = kepingGambar(id), kilau = new Kilau(d.scene), badan = new Float32Array(PANJANG), a = new THREE.Vector3(), b = new THREE.Vector3(), lepas = new THREE.Vector3(), q = new THREE.Quaternion(), ATAS = new THREE.Vector3(0, 1, 0);
  const o = d.orang('Dafa') as Ikut | undefined, cari = DAFA_CARI[bagian], ayam = bagian === 'ayam' ? chickens.terdekat(di) : -1;
  let fase: 'cari' | 'tarik' | 'dekat' | 'ambil' | 'jatuh' | 'habis' = 'cari', t = 0, tarik = 0, kaget = 0, jeda = 0, tunda = 0, ke = 0, diam = 0.6, sela = 0.4, malam = 0, siap = false; const antre: [string, string][] = [], ucap = (siapa: string, teks: string) => void antre.push([siapa, teks]);
  d.scene.add(keping); if (ayam < 0) { keping.position.set(di.x, walkHeight(di.x, di.z) + 0.012, di.z); keping.rotation.set(0, 0.7, 0); if (bagian === 'selokan') { /* berdiri di bibir selokan, bersandar ke tepi penutupnya, bagian bawahnya terjepit */ const u = padaJalan(MELATI, 20, 2.09), v = padaJalan(MELATI, 27.16, 2.09); a.set(u.x - v.x, 0, u.z - v.z).normalize().setY(0.3).normalize(); keping.quaternion.setFromUnitVectors(ATAS, a); keping.position.y += 0.008; } } const y0 = keping.position.y;
  if (bagian === 'satu') ucap('Dafa', 'Kamu lihat pinggirnya, aku lihat depannya.'); if (bagian === 'selokan') ucap('Dafa', 'Lihat selokannya juga, Rel.'); if (ayam >= 0) ucap('Farel', 'Woi, ayam! Itu bukan jagung!');
  if (o) { o.patuh = o.dipegang = true; }
  /** Berjalan ke satu titik. true = sudah sampai. */
  const jalan = (k: P2, laju: number, dt: number) => {
    const x = k.x - o!.x, z = k.z - o!.z, l = Math.hypot(x, z); if (l < 0.08) { o!.gerak = { pose: 'diam', laju: 1.4 }; return true; }
    const v = Math.min(l, Math.min(laju, 0.5 + l * 3) * dt); o!.x += (x / l) * v; o!.z += (z / l) * v; o!.yaw += wrap(Math.atan2(x, z) - o!.yaw) * Math.min(1, dt * 7); o!.gerak = { pose: laju > 3.4 ? 'lari' : 'jalan', laju }; return false;
  };
  const lihat = (k: P2, dt: number) => { o!.yaw += wrap(Math.atan2(k.x - o!.x, k.z - o!.z) - o!.yaw) * Math.min(1, dt * 5); };
  const dafa = (dt: number) => {
    if (!o) return; const k = cari[ke % cari.length]; if (Math.hypot(k.x - p.pos.x, k.z - p.pos.z) < 0.9) { o.gerak = { pose: 'diam', laju: 1.4 }; return; } // titiknya sedang ditempati Farel
    if (!jalan(k, Math.hypot(k.x - o.x, k.z - o.z) > 6 ? 4.4 : 1.7, dt)) { diam = 2.2; return; }
    if (ayam >= 0) return lihat(fase === 'cari' ? chickens.di(ayam) : keping.position, dt); if (fase !== 'cari') return lihat(p.pos, dt); if ((diam -= dt) <= 0 && cari.length > 1) ke++;
  };
  const dekat = () => Math.hypot(keping.position.x - p.pos.x, keping.position.z - p.pos.z) < JANGKAU;
  /** Farel melangkah sampai kepingnya terjangkau tangan dan menghadap ke sana. Sesudah itu `siap`. */
  const dekati = (ke: 'tarik' | 'dekat') => {
    fase = ke; t = 0; siap = false; const k = keping.position; lepas.copy(k); q.copy(keping.quaternion);
    p.kendali = (dt) => {
      const x = k.x - p.pos.x, z = k.z - p.pos.z, l = Math.hypot(x, z) || 1, sisa = l - (bagian === 'selokan' ? 0.27 : 0.4), yaw = Math.atan2(x, z); t += dt; p.yaw += wrap(yaw - p.yaw) * Math.min(1, dt * 10); const v = fase !== 'ambil' && sisa > 0.03 && t < 1.6 ? Math.min(1.5, 0.4 + sisa * 4) : 0;
      if (v) { p.pos.x += (x / l) * Math.min(sisa, v * dt); p.pos.z += (z / l) * Math.min(sisa, v * dt); } p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 18); p.speed = v; p.pose = v > 0.3 ? 'jalan' : 'diam'; p.sync(dt);
      if (!v && Math.abs(wrap(yaw - p.yaw)) < 0.25) siap = true;
    };
  };
  const KATA: Record<KepingJatuh, [string, string][]> = { satu: [['Farel', 'Nah, ini satu!'], ['Dafa', 'Itu punyaku! Berarti benar lewat sini.']], selokan: [['Farel', 'Dapat! Basah sedikit, sih.']], ayam: [['Farel', 'Nah, dilepas juga.']] };
  return {
    bebas: true,
    get titik() { return fase === 'cari' && ayam >= 0 ? chickens.di(ayam) : fase === 'cari' || fase === 'jatuh' ? (dekat() ? null : keping.position) : null; },
    tombol: {
      get label() { if (malam || (fase !== 'cari' && fase !== 'jatuh' && fase !== 'tarik') || (ayam >= 0 && fase === 'cari') || !dekat()) return null; return p.riding ? (p.speed < 1.2 ? `Turun dari ${p.bike.jenis}` : null) : bagian === 'selokan' ? 'Tahan untuk menarik' : 'Pungut'; },
      use() { if (malam || !dekat() || (fase !== 'cari' && fase !== 'jatuh') || (ayam >= 0 && fase === 'cari')) return; if (p.riding) return p.naikTurun(); hud.ukur(null); dekati(bagian === 'selokan' ? 'tarik' : 'dekat'); },
    },
    update(dt) {
      if (fase === 'habis') return; sela -= dt; if (sela <= 0 && antre.length) { const [n, k] = antre.shift()!; hud.gumam(n, k, 3); sela = 3; } dafa(dt);
      if (Math.hypot(p.pos.x - di.x, p.pos.z - di.z) > PERGI && (fase === 'cari' || fase === 'jatuh')) { fase = 'habis'; return d.batal(); }
      if (s.hour >= MALAM && !malam && (fase === 'cari' || fase === 'jatuh')) { malam = 2.6; antre.length = 0; hud.gumam('Dafa', 'Besok aja, udah mau Magrib.', 3); } if (malam) { if ((malam -= dt) <= 0) { fase = 'habis'; d.batal(); } return; }
      if (fase === 'dekat' && siap) { fase = 'ambil'; t = 0; }
      if (fase === 'tarik') {
        const tahan = d.input.held('interaksi'); if (siap && tahan) { if (!tarik) ucap('Dafa', 'Pelan-pelan, nanti jatuh ke bawah!'); tarik += dt / TARIK; } else tarik = Math.max(0, tarik - dt * 0.8); hud.ukur(tarik, 'Terselip', 'tazos');
        if (tarik >= 1) { hud.ukur(null); sfx.blip(); lepas.copy(keping.position); fase = 'ambil'; t = 0; } else if (!tahan && !tarik && t > 0.3) { hud.ukur(null); p.kendali = null; fase = 'cari'; } return;
      }
      if (fase === 'cari' && ayam >= 0) {
        jeda -= dt; const c = chickens.di(ayam), l = Math.hypot(c.x - p.pos.x, c.z - p.pos.z);
        if (kaget >= KEJAR) { if ((tunda += dt) < 0.9) return; fase = 'jatuh'; t = 0; lepas.copy(keping.position); q.copy(keping.quaternion); return; }
        if (jeda <= 0 && l < DEKAT_AYAM) { chickens.kagetkan(ayam); kaget++; jeda = 1.5; hud.ukur(kaget / KEJAR, 'Ayamnya capek', 'tazos'); if (kaget === 1) ucap('Dafa', 'Kejar, Rel! Jangan sampai ditelan!'); } return;
      }
      if (fase === 'jatuh') { if (t === 0) { hud.ukur(null); sfx.blip(); } t += dt; return; }
      if (fase === 'ambil') { const lama = t; t += dt; if (lama < T.angkat && t >= T.angkat) { sfx.coin(); antre.length = 0; sela = 0; for (const k of KATA[bagian]) ucap(...k); } if (t >= T.selesai && !antre.length && sela <= (bagian === 'satu' ? 0.6 : 1.4)) { fase = 'habis'; usai(); } else if (t >= T.selesai && p.kendali) p.kendali = null; }
    },
    akhir(dt) {
      if (fase === 'cari' && ayam >= 0) { chickens.paruh(ayam, keping.position, keping.quaternion); keping.quaternion.multiply(q.setFromAxisAngle(ATAS, 0.3)); }
      if (fase === 'jatuh') { const y = walkHeight(lepas.x, lepas.z) + 0.012, u = Math.min(1, t / 0.45); keping.position.set(lepas.x, y + (lepas.y - y) * (1 - u * u), lepas.z); keping.rotation.set(Math.PI * 2 * u, 0.7, 0); }
      const turun = fase === 'ambil' ? (bagian === 'selokan' ? 1 : halus(0, T.genggam, t)) * (1 - halus(T.genggam + 0.05, T.angkat, t)) : halus(0, 0.12, tarik), w = fase === 'ambil' ? (bagian === 'selokan' ? 1 : halus(0, T.genggam * 0.8, t)) * (1 - halus(T.saku, T.selesai, t)) : turun;
      if (turun > 0.01 || w > 0.01) {
        badan.fill(0); badan[N.dada] = 0.5 * turun; badan[N.leher] = 0.12 * turun + 0.18 * w; badan[N.jongkok] = 0.95 * turun; p.char.lakon(badan);
        const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), u = p.char.root.scale.x; a.copy(lepas); if (fase !== 'ambil') a.copy(keping.position).add(b.set(Math.sin(t * 20) * 0.003, 0.02 * tarik, 0)); else { const m = halus(T.genggam, T.angkat, t), k = halus(T.angkat + 0.3, T.saku, t); b.set(p.pos.x + sn * 0.3 - cs * 0.05, p.pos.y + 0.84 * u, p.pos.z + cs * 0.3 + sn * 0.05); a.lerp(b, m); b.set(p.pos.x - cs * 0.17 + sn * 0.05, p.pos.y + 0.45 * u, p.pos.z + sn * 0.17 + cs * 0.05); a.lerp(b, k); }
        p.char.genggam('R', fase === 'ambil' && t < T.genggam - 0.1 ? 0.2 : 0.7); p.char.raih('R', a, w);
      }
      if (fase === 'ambil' && t >= T.genggam) { p.char.telapakTangan('R', keping.position); keping.quaternion.slerp(q.setFromEuler(new THREE.Euler(1.25, p.yaw + Math.PI, 0, 'YXZ')), Math.min(1, dt * 9)); keping.visible = t < T.saku; } else if (fase === 'tarik') { keping.position.y = y0 + tarik * 0.03; keping.position.x = di.x + Math.sin(t * 23) * 0.002 * +(tarik > 0); }
      kilau.update(dt, (fase === 'cari' && ayam < 0) || (fase === 'jatuh' && t > 0.5) ? keping.position : null);
    },
    tutup() { hud.ukur(null); p.batasLaju = Infinity; p.kendali = null; p.char.usaiEkspresi(); keping.removeFromParent(); keping.geometry.dispose(); kilau.buang(); if (o) { o.patuh = o.dipegang = false; o.gerak = undefined; } },
  };
};

/** Ronde pertama di depan warung: kepingnya dipinjami Dafa, jadi kalah pun tidak kehilangan apa-apa. */
export const ajarKeping: Buat = (d, usai) => aduTazos('Dafa', { farel: ['rizky', 'bebek'], lawan: ['mujair', 'yuyu'] }, true)(d, usai);
