import type { Game } from '../game/game';
import { SIFAT, jarakBerhenti, rasa } from '../game/spekSepeda';

// Tombol G: mencoba sepeda siapa saja, tanpa melihat aturan siapa boleh naik apa. Hanya di mode pengembangan.
export function pasangCobaSepeda(g: Game) {
  const p = g.player, naik = (i: number) => {
    if (p.riding) p.toggleBike(); const b = p.warga[i], d = p.asal[i].data!, r = rasa(d.spek); p.parkBike(p.pos.x, p.pos.z, p.yaw, b); p.toggleBike(b);
    g.hud.toast(`${d.pemilik}, ${d.bentuk} ${d.ukuran}: ${SIFAT.map((k) => `${k} ${d.spek[k]}`).join(', ')}. Laju ${r.laju.map((v) => v.toFixed(1)).join('/')} m/detik, berhenti ${jarakBerhenti(d.spek, r.laju[1]).toFixed(1)} m`, 8);
  };
  const farel = () => { if (p.riding) p.toggleBike(); delete g.s.misi.utangYanto; g.s.tamat.utangYanto ??= g.s.day; p.aturMilik(true); p.parkBike(p.pos.x, p.pos.z, p.yaw); p.toggleBike(p.milik); };
  const daftar = (dari = 0) => {
    const semua = p.asal.map((q, i) => ({ q, i })).filter(({ q }) => q.data).reverse(), isi = semua.slice(dari, dari + 6);
    g.hud.ask('Developer', 'Coba sepeda siapa?', [...(dari ? [] : [{ text: 'Farel (misi Mas Yanto dianggap tamat)', run: farel }]), ...isi.map(({ q, i }) => ({ text: `${q.pemilik}: ${q.data!.bentuk} ${q.data!.ukuran}`, run: () => naik(i) })), ...(dari + 6 < semua.length ? [{ text: 'Lainnya', run: () => daftar(dari + 6) }] : []), { text: 'Batal' }]);
  };
  addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && g.aman && !g.dijeda && !g.ruang.aktif && !p.aksi) daftar(); });
}
