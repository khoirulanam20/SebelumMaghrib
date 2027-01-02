import * as THREE from 'three';
import { layar, tulisanTombol } from '../../core/setelan';
import { mainkan, sfx } from '../../core/audio';
import { soft } from '../../core/materials';
import { wrap } from '../../actors/player';
import { walkHeight } from '../../world/layout';
import { kanvasTazos } from '../../ui/gambarTazos';
import { Pemeran, type Titik } from '../pemeran';
import { punyaGaco } from '../kepingAturan';
import { AduTepuk, BERAT_GACO, PAS, tepukanLawan, terima, type TemanTazos } from '../tazosAturan';
import { duniaLepas, siapkanFisika } from '../fisika';
import type { Buat, Orang } from './jenis';

/** Jari-jari keping (dibesarkan supaya terlihat), jarak yang dihitung meleset penuh, dan lama satu tepukan sampai kepingnya mendarat. */
const R = 0.052, TEBAL = 0.011, MELESET = 0.16, HANTAM = 0.13, TERBANG = 0.75;
/** Dengan mesin fisika: lama kepingnya berhamburan, lalu lama dikumpulkan lagi (detik). */
const HAMBUR = 0.9, KUMPUL = 0.38, LANGKAH = HAMBUR * 60;
const MENANG: Record<TemanTazos, string> = { Rizky: 'Tanganku tadi licin, bekas umpan.', Nabila: 'Sekali lagi. Aku belum serius.', Dafa: 'Itu angin! Anginnya bantuin kamu!' }, KALAH: Record<TemanTazos, string> = { Rizky: 'Hore! Biasanya aku yang kalah.', Nabila: 'Makanya, bidik dulu baru tepuk.', Dafa: 'Tuh kan! Tepukan maut!' };
interface Keping { m: THREE.Mesh; dari: THREE.Vector3; ke: THREE.Vector3; putar: number; putarKe: number; q0: number; q1: number; tinggi: number }
/** Tepuk keping gambar: tumpukan ditepuk bergantian, yang terbalik jadi milik yang menepuk. Taruhannya sudah keluar dari koleksi Farel. `latihan` = semua kepingnya pinjaman dan balik ke yang punya. */
export const aduTazos = (teman: TemanTazos, taruhan: { farel: string[]; lawan: string[] }, latihan = false): Buat => (d, usai) => {
  const p = d.player, h = d.hud, o = d.orang(teman)! as Orang & { laju?: number }, T = tulisanTombol, main = new AduTepuk(taruhan, latihan || Math.random() < 0.6 ? 0 : 1, punyaGaco(d.s) ? BERAT_GACO : 1), bawa = (id: string[]) => { if (!latihan) terima(d.s, ...id); }; if (p.riding) p.toggleBike(); void siapkanFisika();
  const l = Math.hypot(o.x - p.pos.x, o.z - p.pos.z) || 1, ux = (o.x - p.pos.x) / l, uz = (o.z - p.pos.z) / l, C = { x: (o.x + p.pos.x) / 2, z: (o.z + p.pos.z) / 2 }, y0 = walkHeight(C.x, C.z) + 0.012, yaw0 = Math.atan2(ux, uz), semula = { x: p.pos.x, z: p.pos.z };
  o.patuh = true; o.ke = { x: C.x + ux * 0.58, z: C.z + uz * 0.58 }; o.laju = 1.2; const aku = new Pemeran('Farel', p.char, null), dia = new Pemeran(teman, o.c, o);
  const bentuk = new THREE.CylinderGeometry(R, R, TEBAL, 26), tepi = soft({ color: 0xf4f0e4 }), kulit = new Map<string, THREE.Material>(), bahan = (id: string) => { let m = kulit.get(id); if (!m) { const t = new THREE.CanvasTexture(kanvasTazos(id, 256)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; kulit.set(id, (m = soft({ map: t }))); } return m; };
  /** Gambarnya di bawah sampai kepingnya terbalik. */
  const semua = new Map<{ id: string }, Keping>(), diTumpuk = (i: number, v: THREE.Vector3) => v.set(C.x + Math.sin(i * 2.3) * 0.006, y0 + TEBAL * (i + 0.5), C.z + Math.cos(i * 2.3) * 0.006);
  main.tumpuk.forEach((q, i) => { const m = new THREE.Mesh(bentuk, [tepi, bahan('belakang'), bahan(q.id)]); m.castShadow = true; d.scene.add(m); diTumpuk(i, m.position); m.rotation.order = 'YXZ'; m.rotation.y = i * 1.7; semua.set(q, { m, dari: m.position.clone(), ke: m.position.clone(), putar: 0, putarKe: 0, q0: i * 1.7, q1: i * 1.7, tinggi: 0 }); });
  const cincin = (r: number, tebal: number, warna: number) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - tebal, r, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.95, depthWrite: false })); m.renderOrder = 2; d.scene.add(m); return m; };
  const bidikan = cincin(0.045, 0.012, 0xffffff), kuat = cincin(1, 0.07, 0xff8a2b); // yang kedua menyusut selama ditahan, dan pas di tepi tumpukan saat tenaganya pas
  let fase: 'bidik' | 'tepuk' | 'usai' = 'bidik', t = -0.6, tahan = 0, tenaga = 0, geserX = 0, geserZ = 0, yaw = d.input.yaw, umur = Math.random() * 9, hasil: boolean[] | null = null, rencana = { x: 0, z: 0, tenaga: 0 }, siapa = main.giliran, beres = false, usaiT = 0, tumpukLama = [...main.tumpuk], tunjuk = false;
  const bidik = new THREE.Vector3(), A = new THREE.Vector3(), KAM = new THREE.Vector3(), sisi = { x: uz, z: -ux };
  const siap = () => { fase = 'bidik'; t = 0; tahan = tenaga = geserX = geserZ = 0; siapa = main.giliran; if (siapa) { const q = tepukanLawan(teman, Math.random), a = Math.random() * 6.3; rencana = { x: Math.cos(a) * q.meleset * MELESET, z: Math.sin(a) * q.meleset * MELESET, tenaga: q.tenaga }; } };
  siap(); t = -0.6;
  const petunjuk = (ya: boolean) => { if (ya === tunjuk) return; tunjuk = ya; h.ajar(ya ? (layar.sentuh ? [['Jempol kiri', 'menahan bidikan'], ['Tombol kanan', 'tahan, lepas waktu lingkarannya pas']] : [[`${T('kiri')} ${T('kanan')} / mouse`, 'menahan bidikan'], [`${T('interaksi')} / klik`, 'tahan, lepas waktu lingkarannya pas']]) : null); };
  const papan = () => h.ukur(siapa ? 0 : tenaga, `Farel ${main.dapat[0].length}  ·  ${teman} ${main.dapat[1].length}  ·  sisa ${main.tumpuk.length}`, 'tazos');
  let rekaman: Float32Array | null = null, salah = Infinity, siapHasil: boolean[] | null = null, tambahan: { sumbu: THREE.Vector3; lama: number }[] = []; const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), E = new THREE.Euler(), V1 = new THREE.Vector3();
  /** Siapa yang terbalik sudah ditentukan aturannya. Gerakannya dihitung dulu sampai selesai selama tangannya masih turun, lalu tinggal diputar. Diulang di gambar berikutnya kalau ada yang terlalu jauh atau bersandar.
   *  Keping yang jatuh di sisi yang keliru diberi setengah putaran tambahan selama di udara (`tambahan`). Bentuknya sama dari kedua sisi, jadi tumbukannya tetap benar. */
  const cobaHambur = (balik: boolean[], k: number) => {
    if (!salah) return; const w = duniaLepas(y0, 0.05); if (!w) return; const n = tumpukLama.length, diam = [...semua.values()].filter((g) => !tumpukLama.some((q) => semua.get(q) === g)), putaran = Math.random() * 6.3, kini: typeof tambahan = [];
    tumpukLama.forEach((q, i) => {
      const { m } = semua.get(q)!, vy = Math.sqrt(19.6 * (0.07 + k * 0.2 * ((i + 1) / n) + (balik[i] ? 0.05 : 0) + Math.random() * 0.03)), T = (2 * vy) / 9.8, a = putaran + (i * 6.28) / n + Math.random() * 0.4, v = 0.16 + k * 0.28 + Math.random() * 0.1, sumbu = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), w1 = (Math.PI * (balik[i] ? 1 : Math.random() < 0.5 ? 0.15 : 2)) / T;
      w.tambah({ bentuk: { keping: [R, TEBAL] }, di: m.position, putar: m.quaternion, laju: new THREE.Vector3(Math.sin(a) * v, vy, Math.cos(a) * v), pusing: sumbu.clone().multiplyScalar(w1).setY((Math.random() - 0.5) * 3), lenting: 0.15, gesek: 0.5, hambat: [0.1, 0.2] });
      kini.push({ sumbu: sumbu.applyQuaternion(Q0.copy(m.quaternion).invert()).setY(0).normalize(), lama: T });
    });
    for (const g of diam) w.tambah({ bentuk: { keping: [R, TEBAL] }, di: g.m.position, putar: g.m.quaternion, diatur: true });
    const r = w.rekam(LANGKAH), lebar = n + diam.length; w.buang(); if (!r) return; let s = 0;
    for (let i = 0; i < n; i++) { const o = (LANGKAH * lebar + i) * 7, atas = 1 - 2 * (r[o + 3] ** 2 + r[o + 5] ** 2); if (Math.abs(atas) < 0.95 || Math.hypot(r[o] - C.x, r[o + 2] - C.z) > 0.42) s++; if (atas > 0 !== balik[i]) kini[i].lama = 0; }
    if (s < salah) { salah = s; rekaman = r; tambahan = kini; }
  };
  /** Memutar rekamannya, lalu kepingnya dikumpulkan: yang terbalik ke tumpukan pemenangnya, sisanya ditumpuk lagi di tengah. */
  const putarRekaman = (r: Float32Array, t: number) => {
    const lebar = semua.size, x = Math.min(LANGKAH, t * 60), i0 = Math.min(LANGKAH - 1, Math.floor(x));
    tumpukLama.forEach((q, i) => {
      const { m, ke, q1 } = semua.get(q)!, a = (i0 * lebar + i) * 7, b = a + lebar * 7, { sumbu, lama } = tambahan[i]; m.position.fromArray(r, a).lerp(V1.fromArray(r, b), x - i0); m.quaternion.fromArray(r, a + 3).slerp(Q0.fromArray(r, b + 3), x - i0);
      if (lama) { const s = Math.min(1, t / (lama * 0.85)); m.quaternion.multiply(Q0.setFromAxisAngle(sumbu, Math.PI * s * s * (3 - 2 * s))); }
      const u = Math.max(0, Math.min(1, (t - HAMBUR) / KUMPUL)); if (!u) return; const e = u * u * (3 - 2 * u); m.position.lerp(ke, e); m.position.y += Math.sin(u * Math.PI) * (0.03 + i * 0.006); m.quaternion.slerp(Q1.setFromEuler(E.set(hasil![i] ? Math.PI : 0, q1, 0, 'YXZ')), e);
    });
  };
  const pukulan = () => ({ m: siapa ? Math.hypot(rencana.x, rencana.z) / MELESET : Math.hypot(bidik.x - C.x, bidik.z - C.z) / MELESET, k: siapa ? rencana.tenaga : tenaga });
  /** Tangannya mulai turun: hasilnya ditentukan di sini, dan baru terlihat saat kena. */
  const ayun = () => { const { m, k } = pukulan(); tumpukLama = [...main.tumpuk]; siapHasil = main.pukul(m, k, Math.random); rekaman = null; salah = Infinity; fase = 'tepuk'; t = 0; hasil = null; };
  const hantam = () => {
    const { m, k } = pukulan(); hasil = siapHasil!; sfx.guncang(0.25 + k * 0.4); mainkan('klik', { vol: 0.6, laju: 0.6 }); const dapat = hasil.filter(Boolean).length; let sisa = 0;
    tumpukLama.forEach((q, i) => { const g = semua.get(q)!; g.dari.copy(g.m.position); g.q0 = g.m.rotation.y; g.tinggi = 0.1 + k * 0.28 * (0.6 + Math.random() * 0.5); g.putar = 0; if (hasil![i]) { const n = main.dapat[siapa].length - dapat + hasil!.slice(0, i).filter(Boolean).length, s = siapa ? 1 : -1; g.ke.set(C.x + ux * s * 0.2 + sisi.x * (0.24 + n * 0.115), y0 + TEBAL * (0.5 + n * 0.2), C.z + uz * s * 0.2 + sisi.z * (0.24 + n * 0.115)); g.putarKe = Math.PI * 3; g.q1 = yaw0 + Math.PI; } else { diTumpuk(sisa++, g.ke); g.putarKe = Math.random() < 0.5 ? 0 : Math.PI * 2; g.q1 = g.q0 + (Math.random() - 0.5) * 3; } });
    if (dapat) siapa ? h.toast(`${teman} dapat ${dapat}`, 1.4) : (sfx.coin(), h.toast(dapat > 1 ? `Dapat ${dapat} sekaligus!` : 'Dapat satu!', 1.4)); else if (!siapa) h.toast(m > 0.75 ? 'Meleset' : k > PAS + 0.12 ? 'Kekencangan, cuma berhamburan' : k < PAS - 0.25 ? 'Kurang kencang' : 'Nggak ada yang terbalik', 1.4);
  };
  const tamat = () => { beres = true; fase = 'usai'; h.prompt(null); petunjuk(false); bawa(main.pulang); const u = main.dapat[0].length - taruhan.farel.length + main.tumpuk.filter((q) => !q.punya).length; hasilnya = u > 0 ? 'menang' : u < 0 ? 'kalah' : 'seri'; u > 0 ? sfx.win() : u < 0 ? sfx.fail() : sfx.coin(); aku.main(u > 0 ? 'jingkrak' : u < 0 ? 'murung' : 'angguk'); dia.main(u < 0 ? 'jingkrak' : u > 0 ? 'geleng' : 'angguk'); h.toast(latihan ? (u > 0 ? 'Menang! Kepingnya balik dulu ke Dafa, ini masih latihan' : 'Sudah bisa caranya. Kepingnya balik ke Dafa') : u > 0 ? `Menang! Bawa pulang ${u} keping ${teman}` : u < 0 ? `Kalah. ${-u} kepingmu jadi punya ${teman}` : 'Seri. Kepingnya balik ke yang punya', 3.2); if (u) h.gumam(teman, (u > 0 ? MENANG : KALAH)[teman], 3); usaiT = 2.2; };
  let hasilnya = 'seri'; const kepala = (q: Titik, v: THREE.Vector3) => (typeof q !== 'string' ? v.set(...q) : (q === 'Farel' ? p.char : o.c).kepala(v)), tengah: Titik = [C.x, y0, C.z];
  return {
    bebas: false, terus: true, fov: 44,
    get berhenti() { return beres ? null : () => { beres = true; fase = 'usai'; hasilnya = 'kalah'; h.prompt(null); petunjuk(false); bawa(main.dapat[0]); h.toast(latihan ? 'Cukup dulu latihannya' : `Kamu menyerah. Taruhannya jadi punya ${teman}`, 2.8); sfx.fail(); aku.main('murung'); dia.main('jingkrak'); usaiT = 1.6; }; },
    update(dt) {
      t += dt; umur += dt; const g = d.input.yaw - yaw; yaw = d.input.yaw; if (fase === 'usai') { if (usaiT > 0 && (usaiT -= dt) <= 0) usai(hasilnya); return; }
      petunjuk(!siapa && fase === 'bidik' && main.ke < 2);
      if (fase === 'bidik' && !siapa) {
        // tangannya tidak pernah diam; arah dorongannya menurut kamera
        const a = d.input.axis(), kx = -Math.cos(yaw0), kz = Math.sin(yaw0), px = a.x * dt * 0.24 - g * 0.3, pz = a.y * dt * 0.24; geserX = Math.max(-0.22, Math.min(0.22, geserX + px)); geserZ = Math.max(-0.22, Math.min(0.22, geserZ + pz));
        const sx = geserX + Math.sin(umur * 1.5) * 0.085 + Math.sin(umur * 2.7 + 1) * 0.045, sz = geserZ + Math.cos(umur * 1.25) * 0.07 + Math.sin(umur * 2.3) * 0.035; bidik.set(C.x + kx * sx + ux * sz, y0, C.z + kz * sx + uz * sz);
        const tekan = t > 0.3 && (d.input.held('interaksi') || d.input.klik.tahan); if (tekan) { tahan += dt; const k = (tahan * 0.8) % 2; tenaga = k > 1 ? 2 - k : k; } else if (tahan) ayun();
        h.prompt(fase === 'bidik' ? (tahan ? 'Lepas untuk menepuk' : 'Tahan untuk tenaga') : null);
      } else if (fase === 'bidik') { const k = Math.min(1, Math.max(0, t) / 1.3), w = 1 - k; bidik.set(C.x + rencana.x + Math.sin(umur * 3) * 0.1 * w, y0, C.z + rencana.z + Math.cos(umur * 2.4) * 0.1 * w); tenaga = 0; h.prompt(null); if (t > 1.5) ayun(); }
      else { h.prompt(null); if (!hasil) { cobaHambur(siapHasil!, pukulan().k); if (t >= HANTAM) hantam(); } if (hasil && t > HANTAM + (rekaman ? HAMBUR + KUMPUL + 0.15 : TERBANG + 0.35)) main.selesai ? tamat() : siap(); }
      if (!beres && (fase !== 'tepuk' || hasil)) papan();
    },
    akhir(dt) {
      if (hasil && rekaman && fase === 'tepuk') putarRekaman(rekaman, t - HANTAM); else if (hasil && fase === 'tepuk') { const k = Math.min(1, (t - HANTAM) / TERBANG); for (const q of tumpukLama) { const g = semua.get(q)!; g.m.position.lerpVectors(g.dari, g.ke, k); g.m.position.y += Math.sin(k * Math.PI) * g.tinggi; g.m.rotation.set(g.putarKe * k, g.q0 + (g.q1 - g.q0) * k, 0, 'YXZ'); } }
      const lihat = fase === 'bidik' && t > 0; bidikan.visible = lihat; bidikan.position.set(bidik.x, y0 + TEBAL * main.tumpuk.length + 0.012, bidik.z); (bidikan.material as THREE.MeshBasicMaterial).color.setHex(Math.hypot(bidik.x - C.x, bidik.z - C.z) < R * 0.8 ? 0x8ee05a : 0xffffff);
      kuat.visible = lihat && !siapa && tahan > 0; kuat.position.set(C.x, bidikan.position.y - 0.004, C.z); kuat.scale.setScalar(Math.max(0.02, 0.2 - (tenaga / PAS) * (0.2 - R - 0.004))); (kuat.material as THREE.MeshBasicMaterial).color.setHex(Math.abs(tenaga - PAS) < 0.08 ? 0x8ee05a : 0xff8a2b);
      const jongkok = fase !== 'usai', x = C.x - ux * 0.56, z = C.z - uz * 0.56, u = Math.min(1, dt * 8); if (jongkok) { p.pos.x += (x - p.pos.x) * u; p.pos.z += (z - p.pos.z) * u; } p.pos.y = walkHeight(p.pos.x, p.pos.z); p.yaw += wrap(yaw0 - p.yaw) * u; p.char.root.position.copy(p.pos); p.char.root.rotation.set(0, p.yaw, 0);
      const sampai = Math.hypot(o.ke ? o.ke.x - o.x : 0, o.ke ? o.ke.z - o.z : 0) < 0.12; if (sampai) o.ke = undefined; if (!o.ke) o.yaw = yaw0 + Math.PI;
      const gaya = (m: Pemeran, kini: boolean, boleh: boolean) => {
        if (jongkok && boleh && m.klip !== 'pungut') m.main('pungut'); if (!jongkok && m.klip === 'pungut') m.main(null); m.lihat = jongkok ? tengah : m === aku ? teman : 'Farel'; m.raihKe = kini && jongkok ? 1 : 0;
        const turun = fase === 'tepuk' ? (t < HANTAM ? t / HANTAM : Math.max(0, 1 - (t - HANTAM) * 3)) : 0, naik = 0.17 + (kini && fase === 'bidik' ? (siapa ? rencana.tenaga * Math.min(1, Math.max(0, t) / 1.3) : tenaga) * 0.16 : 0.1); m.tuju = (v) => v.set(bidik.x, y0 + 0.03 + naik * (1 - turun), bidik.z);
      };
      gaya(aku, siapa === 0, true); aku.update(dt, -1, kepala, true, A); gaya(dia, siapa === 1, !o.ke); dia.update(dt, -1, kepala, true, A, !!o.ke);
    },
    kamera(c, lihat, dt) { const u = Math.min(1, dt * 5); c.position.lerp(KAM.set(C.x - ux * 0.7 + sisi.x * 0.92, y0 + 1.16, C.z - uz * 0.7 + sisi.z * 0.92), u); lihat.lerp(KAM.set(C.x + ux * 0.1 + sisi.x * 0.08, y0 + (innerHeight < 480 ? 0.02 : 0.1), C.z + uz * 0.1 + sisi.z * 0.08), u); return true; },
    tutup() {
      if (!beres) bawa(taruhan.farel); // berhenti di tengah: taruhannya kembali
      h.ukur(null); h.prompt(null); petunjuk(false); p.char.usaiEkspresi(); o.c.usaiEkspresi(); Object.assign(o, { patuh: false, ke: undefined, laju: undefined }); p.teleport(semula.x, semula.z); p.yaw = yaw0; d.input.yaw = yaw0 + Math.PI; d.luncur();
      for (const { m } of semua.values()) m.removeFromParent(); for (const m of [bidikan, kuat]) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } bentuk.dispose(); tepi.dispose(); for (const m of kulit.values()) { (m as THREE.MeshToonMaterial).map?.dispose(); m.dispose(); }
    },
  };
};
