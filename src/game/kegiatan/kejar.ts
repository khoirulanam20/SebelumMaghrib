import { sfx } from '../../core/audio';
import { resolveCircle } from '../../world/collision';
import { diSelokan, walkHeight } from '../../world/layout';
import { MOGOK, SAMPAI, SIAP, TEMBUS, TERTINGGAL, TUNGGU } from '../pelarianAturan';
import type { Buat } from './jenis';

// Mengejar motor Mas Yanto dari Gang Melati sampai pos ronda. Tidak ada gagal: motornya selalu berhenti sendiri di sana.
export const kejar: Buat = (d, usai) => {
  const { player: p, hud, pelarian } = d, b = p.milik, lanjut = pelarian.lewat || Math.hypot(p.pos.x - SIAP.x, p.pos.z - SIAP.z) < 2.6;
  let t = 0, berhenti = 0, bisik = false, ejek = 0, kaki = 0, habis = false;
  if (p.riding && p.bike !== b) p.toggleBike();
  if (!p.riding) {
    if (lanjut) { // menyambung adegannya: sepedanya sudah melaju
      p.parkBike(SIAP.x, SIAP.z, SIAP.yaw, b); p.toggleBike(b); p.vel.set(Math.sin(p.yaw) * 3, 0, Math.cos(p.yaw) * 3); d.input.yaw = p.yaw + Math.PI;
    } else { // dari simpanan: sepedanya menunggu di samping Farel, menghadap ke arah motornya
      const yaw = SIAP.yaw, sisi = [0.75, -0.75, 1.1, -1.1].find((k) => { const q = { x: p.pos.x + Math.cos(yaw) * k, z: p.pos.z - Math.sin(yaw) * k }; return !diSelokan(q.x, q.z) && walkHeight(q.x, q.z) > -0.05 && !resolveCircle(q, 0.45); });
      if (sisi === undefined) p.parkBike(SIAP.x, SIAP.z, yaw, b); else p.parkBike(p.pos.x + Math.cos(yaw) * sisi, p.pos.z - Math.sin(yaw) * sisi, yaw, b);
    }
  }
  pelarian.mulai(p.pos); const mulut = { x: TEMBUS.x[0], z: TEMBUS.z[0] };
  return {
    bebas: true, sepi: true,
    get ajar() { return !p.riding ? 'naik' as const : t > 1.2 ? 'ngebut' as const : undefined; },
    tombol: { get label() { if (p.riding) return p.speed < 1.2 ? 'Turun dari sepeda' : null; return p.sepedaDekat((q) => q === b).d < 1.6 ? 'Naik sepeda' : null; }, use: () => p.naikTurun(b) },
    update(dt) {
      if (habis) return; t += dt; const jatuh = p.aksi?.tahap === 'jatuh'; kaki = p.riding && !jatuh ? 0 : kaki + dt;
      // yang baru jatuh ditunggu sampai naik lagi; yang memilih berjalan kaki tetap diajak lari
      pelarian.kejar(p.pos, jatuh || (kaki > 0 && kaki < 6), !lanjut && !p.riding && t < 8);
      if (pelarian.mendesak) { const kiri = { x: p.pos.x - dt * 1.4, z: p.pos.z + dt * 1.4 }; resolveCircle(kiri, 0.35); if (!diSelokan(kiri.x, kiri.z)) { p.pos.x = kiri.x; p.pos.z = kiri.z; } }
      if (!bisik && t > 1.8 && p.pos.x < mulut.x + 16) { bisik = true; if (p.pos.x > mulut.x - 3) hud.gumam('Rizky', 'Lewat gang kecil, Rel! Lebih dekat!', 3.4); }
      if ((ejek -= dt) <= 0 && t > 6 && !pelarian.berhenti && pelarian.tertinggal > TERTINGGAL) { ejek = 16; hud.gumam('Mas Yanto', 'Nggak dengar! Anginnya kencang!', 3.4); }
      if (!pelarian.berhenti) return; const l = Math.hypot(p.pos.x - MOGOK.x, p.pos.z - MOGOK.z);
      if (berhenti === 0 && l > SAMPAI) { sfx.honk({ x: MOGOK.x, y: 1, z: MOGOK.z }, true); hud.toast('Motornya berhenti di pos ronda!', 4); }
      berhenti += dt; if (!p.aksi && ((l < SAMPAI && berhenti > 0.5) || berhenti > TUNGGU)) { habis = true; usai(); }
    },
    tutup() { hud.gumam(null); pelarian.batal(); },
  };
};
