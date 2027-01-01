import * as THREE from 'three';
import { sfx, suaraDialog } from '../../core/audio';
import { PLACES } from '../../world/layout';
import { BATAS_LOLOS, DEKAT_TAGIH, JALUR_KABUR, LAMA_LOLOS, MOGOK, SELISIH, SISA_BATUK, TEMBUS, ZONA, babakUlang, kejaran } from '../pelarianAturan';
import { bacaan } from '../pemeran';
import { LANTAI } from '../tenaga';
import type { Buat } from './jenis';
import { Rintangan } from './rintangan';

// Mengejar motor Mas Yanto dari Gang Melati, lapangan, dan Dusun Kidul sampai mogok di pos ronda. Farel menagih tiga kali sambil memepet. Mas Yanto bisa lolos: kejarannya diulang dari babak terakhir.
// Sebelumnya ada cutscene pendek: Mas Yanto menyalip dari belakang, jadi Farel tidak mungkin berangkat duluan.
type Ucap = [siapa: string, teks: string, saat?: () => void];
const KAGET = 'Lho, kok kamu punya sepeda?!', UTANG = 'Mas Yanto! Utang di warung Mbah, empat ribu!', KABUR = 'Waduh! Kapan-kapan, ya!', BATUK = 'Lho, lho... kok motornya batuk-batuk?';
const TAGIH = ['Mas Yanto! Tunggu!', 'Cuma empat ribu, Mas!', 'Kata Mbah, hari ini!'], JAWAB = ['Nggak dengar! Anginnya kencang!', 'Besok! Sumpah, besok!'];
export const KATA_KEJAR = [KAGET, UTANG, KABUR, BATUK, ...TAGIH, ...JAWAB, 'Lewat gang kecil, Rel! Lebih dekat!'];

export const kejar: Buat = (d, usai) => {
  const { player: p, hud, input, s, pelarian } = d, b = p.milik, mulut = { x: TEMBUS.x[0], z: TEMBUS.z[0] }, B = PLACES.belajar;
  let fase: 'naik' | 'datang' | 'kabur' | 'mogok' = 'naik', t = 0, u = 0, bidik = 0, bisik = false, tagihan = 0, gas = 0, tertinggal = 0, lolos = 0, ingat = false, kaki = 0, lesu = false, batuk = false, habis = false, sudahMogok = false, dekatMogok = false;
  let antre: Ucap[] = [], kini: Ucap | null = null, kt = 0, lama = 0; const jauh = () => { const q = pelarian.titikMotor; return Math.hypot(q.x - p.pos.x, q.z - p.pos.z); };
  const ucap = (...k: Ucap[]) => { antre.push(...k); }, bicara = (dt: number) => {
    if (kini) { kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(kini[1])) + 1); if (kt < lama) return; kini = null; hud.gumam(null); }
    const k = antre.shift(); if (!k) return; kini = k; kt = 0; lama = bacaan(k[1]); hud.gumam(k[0], k[1], 30); k[2]?.();
  };
  if (p.riding && p.bike !== b) p.toggleBike(); const jarak = Math.hypot(b.root.position.x - p.pos.x, b.root.position.z - p.pos.z); if (!p.riding && (jarak > 14 || (jarak > 4 && !d.terlihat({ x: b.root.position.x, z: b.root.position.z })))) p.parkBike(B.x, B.z + 1.05, -Math.PI / 2, b); // simpanan yang sepedanya tertinggal jauh
  const halang = new Rintangan(d.scene, (q) => { const l = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); return l > 60 || (l > 14 && !d.terlihat(q)); });
  void suaraDialog.siap(KATA_KEJAR);
  const F = new THREE.Vector3(), M = new THREE.Vector3(); let dF = 0, arah = 0, sisi = 1;
  /** Cutscene menyalip: dimulai begitu Farel duduk di sepedanya. */
  const salip = () => {
    fase = 'datang'; u = bidik = 0; pelarian.mulai(p.pos); const q = JALUR_KABUR.dekat(p.pos); dF = q.s; const j = JALUR_KABUR.di(dF); arah = j.yaw; sisi = Math.cos(arah) * (p.pos.x - j.x) - Math.sin(arah) * (p.pos.z - j.z) < 0 ? -1 : 1; // sisi jalan tempat Farel berhenti
    hud.prompt(null); hud.lakon(true); hud.lewati(0); sfx.siul();
  };
  const lepas = (dilewati: boolean) => { fase = 'kabur'; gas = 2.5; hud.lakon(false); if (dilewati) { antre = []; if (kini) { kini = null; hud.gumam(null); } pelarian.lompati(dF + 17, 8.5); } input.yaw = arah + Math.PI; d.luncur(); hud.toast('Kejar Mas Yanto!', 2.4); };
  /** Tempat di sekitar Farel: `maju` ke arah kaburnya, `samping` ke sisi jalan tempat Farel. */
  const di = (v: THREE.Vector3, maju: number, samping: number, y: number) => v.set(F.x + Math.sin(arah) * maju + Math.cos(arah) * samping * sisi, F.y + y, F.z + Math.cos(arah) * maju - Math.sin(arah) * samping * sisi);
  /** Ditagih: ia menjawab sambil oleng, lalu ngegas lagi. Yang ketiga kalinya motornya batuk. */
  const tagih = () => { const k = tagihan++; ucap(['Farel', TAGIH[k]], k < 2 ? ['Mas Yanto', JAWAB[k], () => { pelarian.goyang(); gas = 3.4; }] : ['Mas Yanto', BATUK, () => { pelarian.goyang(); batuk = true; }]); };
  const bolehTagih = () => fase === 'kabur' && tagihan < 3 && gas <= 0 && !antre.length && !(kini && kini[0] === 'Farel') && p.riding && !p.aksi && pelarian.d >= ZONA[tagihan] && jauh() < DEKAT_TAGIH;
  /** Pindah selagi layar gelap: Farel di atas sepedanya, `SELISIH` meter di belakang motor. */
  const letakkan = (di: number) => { tertinggal = 0; const q = JALUR_KABUR.di(di - SELISIH); antre = []; gas = 0; if (kini) { kini = null; hud.gumam(null); } if (p.riding) p.toggleBike(); p.parkBike(q.x, q.z, q.yaw, b); p.toggleBike(b); p.speed = 0; input.yaw = q.yaw + Math.PI; s.tenaga = Math.max(s.tenaga, 0.6); pelarian.ulang(di); };
  const ulang = () => { lolos++; hud.gagal(kaki >= 5 ? 'Mas Yanto lolos. Kamu harus naik sepeda.' : 'Mas Yanto lolos.', [{ text: 'Coba lagi', run: () => letakkan(babakUlang(pelarian.d)) }, ...(lolos >= 3 ? [{ text: 'Lewati bagian ini', run: () => { tagihan = 3; letakkan(JALUR_KABUR.panjang - SISA_BATUK - 1); } }] : [])]); };
  return {
    get bebas() { return fase !== 'datang' && !(fase === 'mogok' && dekatMogok); }, terus: true, sepi: true, get titik() { return fase === 'naik' ? { x: b.root.position.x, z: b.root.position.z } : pelarian.titikMotor; }, get fov() { return fase === 'datang' ? (bidik === 2 ? 50 : 42) : undefined; }, get ngebut() { return fase === 'kabur' && p.riding && !p.aksi ? Math.max(0, Math.min(1, (p.speed - 6.4) / 2.2)) : 0; },
    get ajar() { return !p.riding && fase !== 'mogok' ? 'naik' as const : fase === 'kabur' ? 'ngebut' as const : undefined; },
    tombol: { get label() { if (bolehTagih()) return 'Tagih!'; if (p.riding) return p.speed < 1.2 && fase === 'kabur' ? 'Turun dari sepeda' : null; return fase !== 'mogok' && p.sepedaDekat((q) => q === b).d < 1.6 ? 'Naik sepeda' : null; }, use: () => { if (bolehTagih()) tagih(); else p.naikTurun(b); } },
    update(dt) {
      if (habis) return; t += dt; bicara(dt); const l = jauh(), jatuh = p.aksi?.tahap === 'jatuh'; kaki = p.riding && !jatuh ? 0 : kaki + dt; gas = Math.max(0, gas - dt);
      if (fase === 'naik') { if (p.riding && p.bike === b && !p.aksi && p.speed < 1.5) salip(); else if (p.riding && !p.aksi && t > 0.2) p.speed = Math.max(0, p.speed - dt * 7); }
      else if (fase === 'datang') { // dilihat dari depan Farel, lalu motornya lewat, lalu dari belakang Farel waktu ia menjauh
        u += dt; const maju = pelarian.d - dF; if (u > 0.5 && input.hit('interaksi')) return lepas(true);
        if (bidik === 0 && maju > -9) { bidik = 1; ucap(['Mas Yanto', KAGET]); } if (bidik === 1 && maju > 5.5) { bidik = 2; ucap(['Farel', UTANG], ['Mas Yanto', KABUR]); }
        pelarian.kejar(p.pos, maju > 1.5 ? { gas: true } : { laju: maju > -9 ? 5 : 9 }); if (bidik === 2 && maju > 20) lepas(false);
            } else if (fase === 'kabur') {
        if (pelarian.hampirMogok && !batuk) { batuk = true; ucap(['Mas Yanto', BATUK]); }
        pelarian.kejar(p.pos, { gas: gas > 0, batuk, lambat: 1 - 0.09 * Math.min(2, Math.max(0, lolos - 1)) });
        if (!bisik && p.pos.x < mulut.x + 15 && p.pos.x > mulut.x - 2 && Math.abs(p.pos.z - mulut.z) < 5) { bisik = true; if (!kini) ucap(['Rizky', 'Lewat gang kecil, Rel! Lebih dekat!']); }
        // mengebut memakai tenaga sungguhan: sesudah habis ia harus mengayuh biasa dulu
        if (s.tenaga <= LANTAI + 0.004) lesu = true; else if (s.tenaga > 0.34) lesu = false; if (lesu) s.lelah = true;
        const lepas = ((l > BATAS_LOLOS && pelarian.tertinggal > 0) || kaki >= 5) && !batuk; tertinggal = lepas ? tertinggal + dt : Math.max(0, tertinggal - dt * 2); if (tertinggal > 2.5 && !ingat) { ingat = true; hud.toast(kaki >= 5 ? 'Nggak bakal kekejar jalan kaki. Naik sepedamu!' : 'Mas Yanto makin jauh!', 2.4); } if (!tertinggal) ingat = false;
        if (tertinggal > LAMA_LOLOS && !hud.busyFade) return ulang();
        if (pelarian.berhenti) fase = 'mogok';
      } else { // motornya mati di pos ronda. Cutscene-nya mulai begitu Farel mendekat
        pelarian.kejar(p.pos, {}); if (!sudahMogok && l < 45) { sudahMogok = true; hud.toast('Motornya mogok! Samperin!', 3); }
        dekatMogok ||= Math.hypot(p.pos.x - MOGOK.x, p.pos.z - MOGOK.z) < (p.riding ? 9 : 6); if (dekatMogok && p.riding && !p.aksi) p.naikTurun(); // ia mengerem dan turun sendiri, lalu cutscene-nya menyambung
        if (dekatMogok && !p.riding && !p.aksi && !kini && !antre.length) { habis = true; hud.gumam(null); kejaran.farel = { x: p.pos.x, z: p.pos.z }; const q = b.root; kejaran.sepeda = { x: q.position.x, z: q.position.z, yaw: q.rotation.y }; return usai(); }
      }
      const v = p.vel; if (halang.update(dt, { x: p.pos.x, z: p.pos.z, vx: v.x, vz: v.z, naik: p.riding && !p.aksi }, pelarian.titikMotor)) p.menabrakOrang('oleng');
    },
    kamera(c, lihat) {
      if (fase !== 'datang') return false; F.copy(p.pos); M.set(pelarian.titikMotor.x, F.y + 0.9, pelarian.titikMotor.z);
      if (bidik === 0) { di(c.position, 2.5 - u * 0.12, 0.75, 1.15); di(lihat, -3, -0.35, 0.95); }
      else if (bidik === 1) { di(c.position, 5.4, 1.5, 1.25); di(lihat, 0.5, -0.5, 0.95).lerp(M, 0.35); }
      else { di(c.position, -2.7, 0.55, 1.65); di(lihat, 4, -0.3, 1).lerp(M, 0.45); }
      return true;
    },
    tutup() { if (fase === 'datang') hud.lakon(false); if (!habis) { hud.gumam(null); pelarian.batal(); } d.titip({ update: () => halang.bereskan(p.pos), buang: () => halang.buang() }); },
  };
};
