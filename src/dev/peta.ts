import data from '../world/desa.json';
import { cekPeta, depan, diBangunan, sudut, type Desa } from '../world/cekPeta.ts';
import { buatJalur, semuaJalur, type Jalur } from '../world/jalur.ts';

/** Peta desa dari atas, digambar dari desa.json: ?pratinjau=peta. Hasil pemeriksa peta tampil di pojok. Hanya saat pengembangan. */
export function peta() {
  const d = data as unknown as Desa, hasil = cekPeta(d), jalur = semuaJalur(d.jalan), saluran = buatJalur('saluran', { lebar: d.lebar_saluran, jenis: 'air', titik: d.saluran });
  const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:50;background:#9bbf68';
  document.body.append(c);
  const B = { x0: -130, x1: 100, z0: -130, z1: 130 };
  const draw = () => {
    const r = devicePixelRatio, W = (c.width = innerWidth * r), H = (c.height = innerHeight * r), k = Math.min(W / (B.x1 - B.x0), H / (B.z1 - B.z0));
    const g = c.getContext('2d')!, X = (x: number) => (x - B.x0) * k + (W - (B.x1 - B.x0) * k) / 2, Z = (z: number) => (z - B.z0) * k;
    const poly = (p: number[][], fill: string, stroke?: string) => {
      g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath();
      g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2 * r; g.stroke(); }
    };
    const garis = (j: Jalur, lebar: number, warna: string) => {
      g.beginPath(); j.x.forEach((x, i) => (i ? g.lineTo(X(x), Z(j.z[i])) : g.moveTo(X(x), Z(j.z[i]))));
      g.strokeStyle = warna; g.lineWidth = lebar * k; g.lineCap = g.lineJoin = 'round'; g.stroke();
    };
    const teks = (t: string, x: number, z: number, size = 11, warna = '#2a1a12') => {
      g.font = `600 ${size * r}px "Baloo 2", sans-serif`; g.textAlign = 'center'; g.lineWidth = 3 * r; g.strokeStyle = '#fff8ea'; g.strokeText(t, X(x), Z(z)); g.fillStyle = warna; g.fillText(t, X(x), Z(z));
    };
    g.clearRect(0, 0, W, H);
    d.hamparan_sawah.forEach((p) => poly(p, '#c2dc62', '#8fa84a'));
    // kali
    g.beginPath(); for (let z = B.z0; z <= B.z1; z += 2) { const x = d.kali.x + d.kali.ayun * Math.sin(z * d.kali.frek); z === B.z0 ? g.moveTo(X(x), Z(z)) : g.lineTo(X(x), Z(z)); }
    g.strokeStyle = '#4aa3c8'; g.lineWidth = d.kali.setengah_lebar * 2 * k; g.lineCap = 'butt'; g.stroke();
    garis(saluran, saluran.lebar, '#4aa3c8');
    poly(d.kebun_bambu, '#5c9148'); poly(d.makam, '#8aa372');
    const L = d.lapangan; poly([[L.x - L.hw, L.z - L.hd], [L.x + L.hw, L.z - L.hd], [L.x + L.hw, L.z + L.hd], [L.x - L.hw, L.z + L.hd]], '#c9ab72', '#ffffff');
    // halaman tanah di sekitar tiap bangunan
    g.fillStyle = '#c9ab72'; for (const b of d.bangunan) { g.beginPath(); g.arc(X(b.x), Z(b.z), (Math.hypot(b.w, b.d) / 2 + 1.5) * k, 0, 7); g.fill(); }
    const warna: Record<string, string> = { aspal: '#676c75', paving: '#b9b3a6', tanah: '#dcc493', setapak: '#d6bd8c' };
    for (const j of jalur) if (j.jenis !== 'aspal') garis(j, j.lebar, warna[j.jenis]);
    for (const j of jalur) if (j.jenis === 'aspal') garis(j, j.lebar, warna.aspal);
    const cat: Record<string, string> = { budi: '#e03030', rumah: '#b5522f', fas: '#3f5fb0', musala: '#218058' };
    for (const b of d.bangunan) {
      poly(sudut(b), cat[b.jenis] ?? '#888', '#5a2c1c');
      const a = diBangunan(b, -b.w / 2, b.d / 2), e = diBangunan(b, b.w / 2, b.d / 2);
      g.beginPath(); g.moveTo(X(a[0]), Z(a[1])); g.lineTo(X(e[0]), Z(e[1])); g.strokeStyle = '#ffe9a8'; g.lineWidth = 2 * r; g.stroke();
    }
    for (const j of jalur) { const i = Math.floor(j.x.length / 2); teks(`${j.nama} ${j.lebar} m`, j.x[i], j.z[i] - 1.5, 9, '#5a4630'); }
    for (const b of d.bangunan) if (!b.nama.startsWith('Warga')) { const [s, v] = depan(b); teks(b.nama, b.x - s * 2, b.z - v * 2 - b.d / 2 - 1); }
    for (const [n, [x, z]] of Object.entries(d.tempat)) { g.beginPath(); g.arc(X(x), Z(z), 3 * r, 0, 7); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = '#3a2a10'; g.lineWidth = r; g.stroke(); teks(n, x, z + 4.5, 8, '#6b3f00'); }
    // skala dan hasil pemeriksa
    g.fillStyle = '#1c1c1c'; g.fillRect(X(-124), Z(122), 20 * k, 2 * r); teks('20 m', -114, 120, 10);
    const baris = [hasil.masalah.length ? `${hasil.masalah.length} masalah` : 'Peta lolos pemeriksaan', ...hasil.masalah, ...hasil.peringatan.map((m) => '(peringatan) ' + m)];
    g.textAlign = 'left'; g.font = `600 ${12 * r}px "Baloo 2", sans-serif`;
    baris.forEach((t, i) => { g.lineWidth = 3 * r; g.strokeStyle = '#fff8ea'; g.strokeText(t, 12 * r, (20 + i * 16) * r); g.fillStyle = i || hasil.masalah.length ? '#b3261e' : '#1f6b3a'; g.fillText(t, 12 * r, (20 + i * 16) * r); });
  };
  addEventListener('resize', draw); draw();
}
