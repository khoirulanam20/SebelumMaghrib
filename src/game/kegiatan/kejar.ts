import { sfx, suaraDialog } from '../../core/audio';
import { PLACES } from '../../world/layout';
import { BATAS_LOLOS, DEKAT_TAGIH, JALUR_KABUR, LAMA_LOLOS, MOGOK, SELISIH, SISA_BATUK, TEMBUS, ZONA, babakUlang, kejaran } from '../pelarianAturan';
import { bacaan } from '../pemeran';
import { LANTAI } from '../tenaga';
import type { Buat } from './jenis';
import { Rintangan } from './rintangan';

// Mengejar motor Mas Yanto dari Gang Melati, lapangan, dan Dusun Kidul sampai mogok di pos ronda. Farel menagih tiga kali sambil memepet. Mas Yanto bisa lolos: kejarannya diulang dari babak terakhir.
type Ucap = [siapa: string, teks: string, saat?: () => void];
const KAGET = 'Lho, kok kamu punya sepeda?!', UTANG = 'Mas Yanto! Utang di warung Mbah, empat ribu!', KABUR = 'Waduh! Kapan-kapan, ya!', BATUK = 'Lho, lho... kok motornya batuk-batuk?';
const TAGIH = ['Mas Yanto! Tunggu!', 'Cuma empat ribu, Mas!', 'Kata Mbah, hari ini!'], JAWAB = ['Nggak dengar! Anginnya kencang!', 'Besok! Sumpah, besok!'];
export const KATA_KEJAR = [KAGET, UTANG, KABUR, BATUK, ...TAGIH, ...JAWAB, 'Lewat gang kecil, Rel! Lebih dekat!'];

export const kejar: Buat = (d, usai) => {
  const { player: p, hud, input, s, pelarian } = d, b = p.milik, mulut = { x: TEMBUS.x[0], z: TEMBUS.z[0] }, B = PLACES.belajar;
  let fase: 'datang' | 'kabur' | 'mogok' = 'datang', t = 0, siul = false, bisik = false, tagihan = 0, gas = 0, tertinggal = 0, lolos = 0, ingat = false, kaki = 0, lesu = false, batuk = false, habis = false, sudahMogok = false;
  let antre: Ucap[] = [], kini: Ucap | null = null, kt = 0, lama = 0; const jauh = () => { const q = pelarian.titikMotor; return Math.hypot(q.x - p.pos.x, q.z - p.pos.z); };
  const ucap = (...k: Ucap[]) => { antre.push(...k); }, bicara = (dt: number) => {
    if (kini) { kt += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) lama = Math.min(kt + sisa, suaraDialog.lama(bacaan(kini[1])) + 1); if (kt < lama) return; kini = null; hud.gumam(null); }
    const k = antre.shift(); if (!k) return; kini = k; kt = 0; lama = bacaan(k[1]); hud.gumam(k[0], k[1], 30); k[2]?.();
  };
  if (p.riding && p.bike !== b) p.toggleBike(); const jarak = Math.hypot(b.root.position.x - p.pos.x, b.root.position.z - p.pos.z); if (!p.riding && (jarak > 14 || (jarak > 4 && !d.terlihat({ x: b.root.position.x, z: b.root.position.z })))) p.parkBike(B.x, B.z + 1.05, -Math.PI / 2, b); // simpanan yang sepedanya tertinggal jauh
  const halang = new Rintangan(d.scene, (q) => { const l = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); return l > 60 || (l > 14 && !d.terlihat(q)); });
  pelarian.mulai(p.pos); void suaraDialog.siap(KATA_KEJAR);
  /** Ditagih: ia menjawab sambil oleng, lalu ngegas lagi. Yang ketiga kalinya motornya batuk. */
  const tagih = () => { const k = tagihan++; ucap(['Farel', TAGIH[k]], k < 2 ? ['Mas Yanto', JAWAB[k], () => { pelarian.goyang(); gas = 3.4; }] : ['Mas Yanto', BATUK, () => { pelarian.goyang(); batuk = true; }]); };
  const bolehTagih = () => fase === 'kabur' && tagihan < 3 && gas <= 0 && !antre.length && !(kini && kini[0] === 'Farel') && p.riding && !p.aksi && pelarian.d >= ZONA[tagihan] && jauh() < DEKAT_TAGIH;
  /** Pindah selagi layar gelap: Farel di atas sepedanya, `SELISIH` meter di belakang motor. */
  const letakkan = (di: number) => { tertinggal = 0; const q = JALUR_KABUR.di(di - SELISIH); antre = []; gas = 0; if (kini) { kini = null; hud.gumam(null); } if (p.riding) p.toggleBike(); p.parkBike(q.x, q.z, q.yaw, b); p.toggleBike(b); p.speed = 0; input.yaw = q.yaw + Math.PI; s.tenaga = Math.max(s.tenaga, 0.6); pelarian.ulang(di); };
  const ulang = () => { lolos++; hud.gagal(kaki >= 5 ? 'Mas Yanto lolos. Kamu harus naik sepeda.' : 'Mas Yanto lolos.', [{ text: 'Coba lagi', run: () => letakkan(babakUlang(pelarian.d)) }, ...(lolos >= 3 ? [{ text: 'Lewati bagian ini', run: () => { tagihan = 3; letakkan(JALUR_KABUR.panjang - SISA_BATUK - 1); } }] : [])]); };
  return {
    bebas: true, sepi: true, get titik() { return pelarian.titikMotor; }, get ngebut() { return fase === 'kabur' && p.riding && !p.aksi ? Math.max(0, Math.min(1, (p.speed - 6.4) / 2.2)) : 0; },
    get ajar() { return !p.riding && fase !== 'mogok' ? 'naik' as const : fase === 'kabur' ? 'ngebut' as const : undefined; },
    tombol: { get label() { if (bolehTagih()) return 'Tagih!'; if (p.riding) return p.speed < 1.2 && fase !== 'datang' ? 'Turun dari sepeda' : null; return fase !== 'mogok' && p.sepedaDekat((q) => q === b).d < 1.6 ? 'Naik sepeda' : null; }, use: () => { if (bolehTagih()) tagih(); else p.naikTurun(b); } },
    update(dt) {
      if (habis) return; t += dt; bicara(dt); const l = jauh(), jatuh = p.aksi?.tahap === 'jatuh'; kaki = p.riding && !jatuh ? 0 : kaki + dt; gas = Math.max(0, gas - dt);
      if (fase === 'datang') { // datang dari belakang Farel, kaget melihat sepedanya waktu sejajar, ditagih, lalu tancap gas ke depan
        if (!siul && l < 30) { siul = true; sfx.siul(); }
        const sampai = l < 6.5 || pelarian.d > ZONA[0] - 14; if (sampai && !kini && !antre.length) ucap(['Mas Yanto', KAGET], ['Farel', UTANG], ['Mas Yanto', KABUR, () => { fase = 'kabur'; gas = 2.6; }]);
        pelarian.kejar(p.pos, { laju: sampai || kini || antre.length ? (l < 5 || pelarian.tertinggal < 2 ? 3 : 1.3) : l < 16 ? 4.2 : 6.6 });
      } else if (fase === 'kabur') {
        if (pelarian.hampirMogok && !batuk) { batuk = true; ucap(['Mas Yanto', BATUK]); }
        pelarian.kejar(p.pos, { gas: gas > 0, batuk, lambat: 1 - 0.09 * Math.min(2, Math.max(0, lolos - 1)) });
        if (!bisik && p.pos.x < mulut.x + 15 && p.pos.x > mulut.x - 2 && Math.abs(p.pos.z - mulut.z) < 5) { bisik = true; if (!kini) ucap(['Rizky', 'Lewat gang kecil, Rel! Lebih dekat!']); }
        // mengebut memakai tenaga sungguhan: sesudah habis ia harus mengayuh biasa dulu
        if (s.tenaga <= LANTAI + 0.004) lesu = true; else if (s.tenaga > 0.34) lesu = false; if (lesu) s.lelah = true;
        const lepas = ((l > BATAS_LOLOS && pelarian.tertinggal > 0) || kaki >= 5) && !batuk; tertinggal = lepas ? tertinggal + dt : Math.max(0, tertinggal - dt * 2); if (tertinggal > 2.5 && !ingat) { ingat = true; hud.toast(kaki >= 5 ? 'Nggak bakal kekejar jalan kaki. Naik sepedamu!' : 'Mas Yanto makin jauh!', 2.4); } if (!tertinggal) ingat = false;
        if (tertinggal > LAMA_LOLOS && !hud.busyFade) return ulang();
        if (pelarian.berhenti) fase = 'mogok';
      } else { // motornya mati. Pemain turun dan mendekat sendiri
        pelarian.kejar(p.pos, {}); if (!sudahMogok && l < 45) { sudahMogok = true; hud.toast('Motornya mogok! Turun, lalu samperin', 4); }
        if (!p.riding && !p.aksi && !kini && !antre.length && Math.hypot(p.pos.x - MOGOK.x, p.pos.z - MOGOK.z) < 4.6) { habis = true; hud.gumam(null); kejaran.farel = { x: p.pos.x, z: p.pos.z }; const q = b.root; kejaran.sepeda = { x: q.position.x, z: q.position.z, yaw: q.rotation.y }; return usai(); }
      }
      const v = p.vel; if (halang.update(dt, { x: p.pos.x, z: p.pos.z, vx: v.x, vz: v.z, naik: p.riding && !p.aksi }, pelarian.titikMotor)) p.menabrakOrang('oleng');
    },
    tutup() { if (!habis) { hud.gumam(null); pelarian.batal(); } d.titip({ update: () => halang.bereskan(p.pos), buang: () => halang.buang() }); },
  };
};
