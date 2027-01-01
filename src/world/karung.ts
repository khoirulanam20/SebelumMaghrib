import * as THREE from 'three';
import { soft } from '../core/materials';
import { daftar } from '../render/kumpulan';
import type { Builder } from './builder';

// Karung penuh yang ditidurkan: badannya gembung, sisi bawahnya rata menekan alas, kedua ujungnya gepeng dan dijahit. Anyaman, garis tepi, cap, dan benang jahitnya dilukis.
type G = CanvasRenderingContext2D;
export type JenisKarung = 'beras' | 'pupuk' | 'goni';
const JENIS: JenisKarung[] = ['beras', 'pupuk', 'goni'], KOL = 512, TIN = 320;
/** Ukuran karung utuh (m): panjang tanpa lidah jahitan, lebar, dan tebal. */
const P = 0.84, L = 0.5, T = 0.3, LIDAH = 0.045;

function lukis(g: G, n: JenisKarung) {
  let b = 11 + JENIS.indexOf(n); const a = () => { b = (b * 16807) % 2147483647; return b / 2147483647; }, goni = n === 'goni', petak = goni ? 5 : 4;
  g.fillStyle = goni ? '#b08a56' : '#e6e1d0'; g.fillRect(0, 0, KOL, TIN);
  // anyaman: pita melintang dan membujur bergantian naik
  for (let y = 0; y < TIN; y += petak) for (let x = 0; x < KOL; x += petak) { const naik = (x / petak + y / petak) % 2; g.fillStyle = naik ? `rgba(255,250,232,${0.1 + a() * 0.14})` : `rgba(70,48,24,${(goni ? 0.14 : 0.07) + a() * 0.1})`; g.fillRect(x, y, petak - 1, petak - 1); }
  const pita = (y: number, h: number, w: string) => { g.globalAlpha = 0.78; g.fillStyle = w; g.fillRect(0, y, KOL, h); g.globalAlpha = 1; };
  const tulis = (t: string, y: number, u: number, w: string, maks: number, f = 'Arial Black, Arial, sans-serif') => { g.font = `900 ${u}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.82; g.fillStyle = w; g.fillText(t, KOL / 2, y, maks); g.globalAlpha = 1; };
  if (n === 'beras') {
    pita(34, 9, '#b8332a'); pita(48, 5, '#2f7a4a'); pita(TIN - 43, 9, '#b8332a'); pita(TIN - 53, 5, '#2f7a4a'); tulis('BERAS', 116, 66, '#b8332a', 300); tulis('PADI MAKMUR', 172, 34, '#2f7a4a', 280); tulis('25 KG', 220, 40, '#b8332a', 150);
    g.strokeStyle = '#2f7a4a'; g.fillStyle = '#c99a2e'; g.lineWidth = 4; for (const s of [-1, 1]) { const x = KOL / 2 + s * 176; g.beginPath(); g.moveTo(x, 226); g.quadraticCurveTo(x + s * 4, 150, x - s * 14, 96); g.stroke(); for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x - s * i * 1.8 + k * 9, 176 - i * 13, 9, 4.5, k * -0.9, 0, 7); g.fill(); } }
  } else if (n === 'pupuk') {
    pita(30, 22, '#2a5f9e'); pita(TIN - 52, 22, '#2a5f9e'); tulis('PUPUK', 112, 58, '#2a5f9e', 280); tulis('UREA', 172, 66, '#c0392b', 260); tulis('ISI BERSIH 50 KG', 226, 27, '#2a5f9e', 300);
  } else { tulis('KUD', 126, 74, '#4a3420', 220); tulis('TANI MAKMUR', 190, 36, '#4a3420', 300); }
  // luntur, debu, dan noda supaya tidak tampak baru
  for (let i = 0; i < 70; i++) { g.fillStyle = goni ? `rgba(120,90,50,${a() * 0.1})` : `rgba(226,218,196,${a() * 0.24})`; g.beginPath(); g.ellipse(a() * KOL, a() * TIN, 8 + a() * 46, 4 + a() * 16, a() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(116,84,48,${0.04 + a() * 0.09})`; g.beginPath(); g.ellipse(a() * KOL, a() * TIN, 10 + a() * 40, 6 + a() * 18, a() * 3, 0, 7); g.fill(); }
  // jahitan di kedua ujungnya
  for (const x of [15, KOL - 15]) { g.fillStyle = 'rgba(60,40,20,.25)'; g.fillRect(x - 5, 0, 10, TIN); g.strokeStyle = goni ? '#e9dcbc' : '#2f5f9a'; g.lineWidth = 4; g.setLineDash([11, 7]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, TIN); g.stroke(); g.setLineDash([]); }
}
let bahan: THREE.Material | null = null;
function bahannya() {
  if (bahan) return bahan; const c = document.createElement('canvas'); c.width = KOL; c.height = TIN * 3; const g = c.getContext('2d')!; JENIS.forEach((n, i) => { g.save(); g.translate(0, i * TIN); g.beginPath(); g.rect(0, 0, KOL, TIN); g.clip(); lukis(g, n); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (bahan = soft({ map: t }));
}
/** Titik di kulit karung. `s` 0..1 sepanjang karung termasuk lidah jahitannya, `a` keliling dari sisi kiri lewat atas. `r` = ragam lekuknya. */
function kulit(s: number, a: number, r: number, v: THREE.Vector3) {
  const pj = P + LIDAH * 2, x = (s - 0.5) * pj, e = Math.min(1, Math.abs(x) / (P / 2)), isi = Math.pow(Math.max(0, 1 - e ** 3.4), 0.62), ujung = e ** 6, c = Math.cos(a), n = Math.sin(a), sudut = (q: number, k: number) => Math.sign(q) * Math.abs(q) ** k;
  const hw = (L / 2) * (0.93 + 0.07 * isi - 0.035 * Math.sin(Math.PI * Math.min(1, e * 1.2)) * (1 - isi)), ht = 0.004 + (T / 2) * isi * (1 + 0.07 * Math.sin(x * 7 + r * 2.1));
  const z = -hw * sudut(c, 0.82), keriput = Math.sin(z * 62 + r * 1.7) * 0.0075 * smooth(0.45, 0.95, e) * isi ** 0.5 + Math.sin(x * 15 + z * 9 + r * 3) * 0.0045 * isi + Math.sin(x * 29 - z * 21 + r) * 0.0022 * isi;
  let y = ht * sudut(n, 0.86); y += n > 0 ? keriput * n : 0; y = y < 0 ? y * 0.82 : y; y += T * 0.41 - 0.03 * ujung + Math.sin(z * 26 + r) * 0.006 * ujung; // ujungnya terkulai sedikit
  return v.set(x + 0.012 * Math.sin(z * 17 + r * 2) * ujung, Math.max(y, 0), z);
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const jadi = new Map<string, THREE.BufferGeometry>();
function bentuk(jenis: JenisKarung, ragam: number, kasar: boolean) {
  const kunci = jenis + ragam + kasar, ada = jadi.get(kunci); if (ada) return ada;
  const ns = kasar ? 9 : 30, na = kasar ? 8 : 28, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), k = JENIS.indexOf(jenis), h = 1e-3;
  for (let i = 0; i <= ns; i++) for (let j = 0; j <= na; j++) {
    const t = (i / ns) * 2 - 1, s = 0.5 + 0.5 * Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35), a = (j / na) * Math.PI * 2; kulit(s, a, ragam, A); pos.push(A.x, A.y, A.z);
    kulit(Math.min(1, s + h), a, ragam, B).sub(kulit(Math.max(0, s - h), a, ragam, C)); kulit(s, a + 0.03, ragam, C).sub(kulit(s, a - 0.03, ragam, D)); B.cross(C).normalize(); if (B.lengthSq() < 0.5) B.set(0, 1, 0); if (B.y * (A.y - T * 0.41) + B.z * A.z < 0) B.negate(); nor.push(B.x, B.y, B.z);
    const w = a <= Math.PI ? a / Math.PI : 2 - a / Math.PI; uv.push(0.004 + s * 0.992, 1 - (k + 0.006 + w * 0.988) / 3);
  }
  for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // arah mukanya disamakan dengan normalnya
  const [p, q, o] = [idx[Math.floor(idx.length / 2)], idx[Math.floor(idx.length / 2) + 1], idx[Math.floor(idx.length / 2) + 2]].map((n) => new THREE.Vector3().fromArray(pos, n * 3)); if (q.sub(p).cross(o.sub(p)).dot(new THREE.Vector3().fromArray(nor, idx[Math.floor(idx.length / 2)] * 3)) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); }
  jadi.set(kunci, g); return g;
}
/** Satu karung di letak Builder saat ini. `y` = alasnya; `miring` = [ke depan, ke samping] kalau bertumpu di karung lain. */
export function karung(b: Builder, jenis: JenisKarung, x: number, y: number, z: number, rot = 0, { s = 1, miring = [0, 0] as [number, number], ragam = 0 } = {}) {
  const m = (b as unknown as { m: THREE.Matrix4 }).m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(miring[0], rot, miring[1], 'YXZ')), new THREE.Vector3(s, s, s))), e = m.elements, mat = bahannya(), r = ragam % 4;
  const penuh = bentuk(jenis, r, false), kasar = bentuk(jenis, r, true); daftar('karung', e[12], e[14], 16, [{ geo: penuh, mat, m }], [{ geo: kasar, mat, m }], { kecil: true, hilang: 90, bayang: [{ geo: kasar, mat, m }] });
}
/** Tebal satu karung di tumpukan (m): yang di atasnya sedikit menekan. */
export const TEBAL_KARUNG = T * 0.84;
