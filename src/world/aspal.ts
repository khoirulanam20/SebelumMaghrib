import { BASAH, LANGIT_AIR, seragamAir } from '../render/air';
import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, toon } from './builder';
import { pita } from './jalan';
import * as L from './layout';
import type { Jalur } from './jalur.ts';
import { LUBANG, RAGAM, UBIN, ubin } from './rusak.ts';

/**
 * Aspal jalan kecamatan yang sudah tua: pudar, bertambal, retak, berlubang, dan tepinya rompal ditutup tanah.
 * Semuanya dilukis di satu atlas berisi 8 ubin (4 kolom x 2 baris). Letak lubangnya dari rusak.ts, sama dengan yang diinjak.
 */
const KOLOM = 4, BARIS = 2, PX = 512, PY = 1024, SETENGAH = 3.55, ASPAL = 2.75;
const sx = PX / (SETENGAH * 2), sy = PY / UBIN;
type G = CanvasRenderingContext2D;

function lukis() {
  const c = document.createElement('canvas'); c.width = PX * KOLOM; c.height = PY * BARIS;
  const g = c.getContext('2d', KANVAS)!;
  for (let v = 0; v < RAGAM; v++) { g.save(); g.translate((v % KOLOM) * PX, Math.floor(v / KOLOM) * PY); g.beginPath(); g.rect(0, 0, PX, PY); g.clip(); satuUbin(g, v); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}
/** Satu ubin. Koordinat dalam meter: u menyilang jalan (0 = garis tengah), s memanjang. Tepi depan dan belakangnya dibuat sama di semua ubin supaya sambungannya tidak terlihat. */
function satuUbin(g: G, v: number) {
  const r = rng(v * 71 + 5), X = (u: number) => (u + SETENGAH) * sx, Y = (s: number) => s * sy;
  /** Bidang tak beraturan di sekitar (u, s). */
  const gumpal = (u: number, s: number, a: number, b: number, kasar: number, n = 18) => { g.beginPath(); for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832, k = 1 + (r() - 0.5) * kasar; g.lineTo(X(u + Math.cos(q) * a * k), Y(s + Math.sin(q) * b * k)); } g.closePath(); };
  const kerikil = (n: number, titik: () => [number, number], ukuran: number, warna: string[]) => { for (let i = 0; i < n; i++) { const [u, s] = titik(), d = ukuran * (0.5 + r()); g.fillStyle = 'rgba(40,34,28,0.45)'; g.beginPath(); g.ellipse(X(u) + 0.8, Y(s) + 1, d * sx, d * sy * 0.8, 0, 0, 6.3); g.fill(); g.fillStyle = warna[Math.floor(r() * warna.length)]; g.beginPath(); g.ellipse(X(u), Y(s), d * sx, d * sy * 0.8, r() * 3, 0, 6.3); g.fill(); } };
  const retak = (u: number, s: number, arah: number, panjang: number, tebal: number, liar = 0.9) => {
    const n = Math.ceil(panjang / 0.13); let a = arah; const p: [number, number][] = [[u, s]];
    for (let i = 0; i < n; i++) { a += (r() - 0.5) * liar; a += (arah - a) * 0.25; u += Math.cos(a) * 0.13; s += Math.sin(a) * 0.13; if (s < 0.25 || s > UBIN - 0.25 || Math.abs(u) > ASPAL) break; p.push([u, s]); }
    for (const [geser, warna, w] of [[1, 'rgba(196,190,178,0.4)', tebal + 0.6], [0, 'rgba(32,31,32,0.85)', tebal]] as const) { g.strokeStyle = warna; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (const [x, y] of p) g.lineTo(X(x) + geser, Y(y) + geser); g.stroke(); }
    return p;
  };
  const bercak = (n: number, warna: string[], a0: number, a1: number) => { for (let i = 0; i < n; i++) { const b = 0.3 + r() * 1.5, s = b + 0.2 + r() * (UBIN - 2 * b - 0.4), u = (r() * 2 - 1) * ASPAL, w = b * (0.4 + r() * 0.5); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${warna[Math.floor(r() * warna.length)]},${a0 + r() * (a1 - a0)})`); q.addColorStop(1, 'rgba(128,124,118,0)'); g.save(); g.translate(X(u), Y(s)); g.scale(w * sx, b * sy); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 6.3); g.fill(); g.restore(); } };

  // badan jalan yang pudar, dua jalur bekas roda, dan debu di tengahnya
  g.fillStyle = '#7b7973'; g.fillRect(0, 0, PX, PY);
  for (const [u, w, warna] of [[-1.4, 1.5, '84,84,86'], [1.4, 1.5, '84,84,86'], [0, 0.7, '158,148,130']] as const) { const q = g.createLinearGradient(X(u - w / 2), 0, X(u + w / 2), 0); q.addColorStop(0, `rgba(${warna},0)`); q.addColorStop(0.5, `rgba(${warna},0.38)`); q.addColorStop(1, `rgba(${warna},0)`); g.fillStyle = q; g.fillRect(X(u - w / 2), 0, w * sx, PY); }
  bercak(26, ['92,92,94', '150,144,132', '104,100,96', '168,154,128'], 0.18, 0.5);
  // butir batu: aspal lamanya aus, jadi batunya kelihatan
  for (let i = 0; i < 15000; i++) { const k = r(); g.fillStyle = k < 0.5 ? `rgba(48,47,48,${0.12 + r() * 0.3})` : `rgba(206,199,184,${0.1 + r() * 0.32})`; const d = 1 + r() * 1.7; g.fillRect(r() * PX, r() * PY, d, d); }

  // sisa marka tengah: putus-putus tiap 7 m dan sudah terkelupas
  for (const s of [3.5, 10.5]) {
    g.fillStyle = 'rgba(232,226,204,0.72)'; g.fillRect(X(-0.07), Y(s - 1.2), 0.14 * sx, 2.4 * sy);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(118,115,109,${0.4 + r() * 0.55})`; gumpal((r() - 0.5) * 0.2, s - 1.25 + r() * 2.5, 0.02 + r() * 0.05, 0.03 + r() * 0.12, 0.8, 7); g.fill(); }
  }

  // tambalan: aspal baru yang lebih gelap, bentuknya kotak miring dan tepinya beraspal cair
  const TAMBAL = [[[-1.4, 9.8, 0.75, 1.0]], [[1.2, 3.4, 0.9, 0.7]], [[1.5, 4.3, 0.8, 1.5], [-1.2, 5.2, 0.5, 0.6]], [[1.1, 10.4, 1.1, 0.8]], [[0.1, 7, 0.62, 2.3], [-1.9, 2.6, 0.5, 0.7]], [[-1.5, 3.6, 0.8, 1.1]], [[-1.1, 9.6, 1.2, 1.5]], [[-1.4, 5.4, 0.7, 1.9], [0.7, 3, 0.55, 0.5]]][v];
  TAMBAL.forEach(([u, s, a, b], i) => {
    const sudut = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [u + p * a + (r() - 0.5) * 0.18, s + q * b + (r() - 0.5) * 0.22]), jejak = () => { g.beginPath(); sudut.forEach(([p, q], k) => { const [p1, q1] = sudut[(k + 1) % 4]; for (let t = 0; t < 1; t += 0.125) g.lineTo(X(p + (p1 - p) * t + (r() - 0.5) * 0.035), Y(q + (q1 - q) * t + (r() - 0.5) * 0.035)); }); g.closePath(); };
    const tua = (v + i) % 3 === 1; jejak(); g.fillStyle = tua ? 'rgba(98,95,90,0.95)' : 'rgba(66,66,69,0.95)'; g.fill(); g.strokeStyle = 'rgba(36,35,37,0.75)'; g.lineWidth = 3.5; g.stroke();
    g.save(); jejak(); g.clip(); for (let k = 0; k < a * b * 1500; k++) { g.fillStyle = r() < 0.55 ? `rgba(30,30,32,${0.2 + r() * 0.4})` : `rgba(168,164,154,${0.12 + r() * 0.3})`; const d = 1 + r() * 2; g.fillRect(X(u + (r() * 2 - 1) * (a + 0.15)), Y(s + (r() * 2 - 1) * (b + 0.15)), d, d); } g.restore();
  });

  // retak memanjang, melintang, dan retak kulit buaya
  for (let i = 0; i < 5; i++) { const p = retak((r() * 2 - 1) * 2.3, 0.6 + r() * 9, 1.57 + (r() - 0.5) * 0.4, 1.5 + r() * 4, 1.2 + r() * 1.2); for (let k = 5; k < p.length; k += 6 + Math.floor(r() * 9)) retak(...p[k], r() < 0.5 ? 0.2 : 2.9, 0.3 + r() * 0.9, 1); }
  for (let i = 0; i < 2; i++) retak(-2.6 + r(), 1.5 + r() * 11, (r() - 0.5) * 0.4, 2 + r() * 3, 1.4);
  const buaya = (u: number, s: number, a: number, b: number) => {
    // jaring retakan: titik kisi digoyang, lalu tetangganya disambung
    const d = 0.17, titik = new Map<string, [number, number]>();
    for (let i = -Math.ceil(a / d); i <= a / d; i++) for (let j = -Math.ceil(b / d); j <= b / d; j++) if (Math.hypot((i * d) / a, (j * d) / b) < 0.85 + r() * 0.25) titik.set(`${i},${j}`, [u + (i + (j % 2) * 0.5 + (r() - 0.5) * 0.75) * d, s + (j + (r() - 0.5) * 0.75) * d]);
    g.lineWidth = 1.5; for (const [k, p] of titik) { const [i, j] = k.split(',').map(Number); for (const q of [`${i + 1},${j}`, `${i},${j + 1}`]) { const o = titik.get(q); if (!o || r() < 0.16) continue; g.strokeStyle = `rgba(34,33,34,${0.45 + r() * 0.4})`; g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(o[0]), Y(o[1])); g.stroke(); } }
  };
  for (const [u, s, a, b] of [[[1.6, 8.2, 0.7, 1.3]], [[-1.7, 8.6, 0.8, 1.2]], [[-1.4, 6.6, 0.8, 1.2]], [[-1.7, 7.6, 0.8, 1]], [[1.7, 4.4, 0.8, 2], [-1.5, 10, 0.9, 1.4]], [[-1.7, 8.8, 0.7, 1.7]], [[1.8, 5.4, 0.6, 1.5]], [[1.6, 7.6, 0.7, 1.4]]][v]) buaya(u, s, a, b);

  // tepi rompal: tanah dan kerikil masuk ke aspal, dengan bibir patahan yang gelap
  for (const sisi of [-1, 1]) {
    const gigit = Array.from({ length: 3 }, () => ({ s: 1.6 + r() * (UBIN - 3.2), a: 0.5 + r() * 0.9, d: 0.2 + r() * 0.42 })), f1 = r() * 6, f2 = r() * 6;
    const tepi = (s: number) => { const k = Math.min(1, s / 1.2, (UBIN - s) / 1.2); let m = 0.16 + k * (0.1 * Math.sin(s * 2.3 + f1) + 0.06 * Math.sin(s * 6.1 + f2)); for (const q of gigit) { const t = 1 - Math.abs(s - q.s) / q.a; if (t > 0) m += q.d * Math.sqrt(t) * k; } return ASPAL - Math.max(0.03, m); };
    const garis: [number, number][] = []; for (let s = 0; s <= UBIN + 1e-6; s += UBIN / 160) { const k = Math.min(1, s / 0.6, (UBIN - s) / 0.6); garis.push([sisi * (tepi(s) + (r() - 0.5) * 0.09 * k), s]); }
    const bidang = () => { g.beginPath(); g.moveTo(X(sisi * 4), Y(0)); for (const [u, s] of garis) g.lineTo(X(u), Y(s)); g.lineTo(X(sisi * 4), Y(UBIN)); g.closePath(); };
    // debu tanah menyebar tipis ke aspal
    for (let i = 0; i < 1500; i++) { const [u, s] = garis[Math.floor(r() * garis.length)], m = r() ** 2 * 0.75; g.fillStyle = `rgba(178,148,108,${0.35 * (1 - m)})`; const d = 1.5 + r() * 3.5; g.fillRect(X(u - sisi * m), Y(s) + (r() - 0.5) * 8, d, d); }
    bidang(); g.fillStyle = '#ac8d65'; g.fill(); g.save(); bidang(); g.clip();
    for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '140,110,76' : '200,170,126'},${0.1 + r() * 0.2})`; const s = 0.8 + r() * (UBIN - 1.6); gumpal(sisi * (2.3 + r() * 1.3), s, 0.08 + r() * 0.3, 0.1 + r() * 0.5, 0.6); g.fill(); }
    g.restore();
    kerikil(330, () => { const [u, s] = garis[Math.floor(r() * garis.length)]; return [u + sisi * r() ** 1.6 * 0.95 - sisi * 0.05, s]; }, 0.018, ['#8d8a83', '#a39d90', '#6f6c68', '#bdb19a']);
for (let i = 1; i < garis.length; i++) { const k = 0.5 + 0.5 * Math.sin(i * 0.31 + f1) * Math.sin(i * 0.13 + f2); g.strokeStyle = `rgba(52,47,43,${0.25 + k * 0.5})`; g.lineWidth = 1 + k * 2; g.beginPath(); g.moveTo(X(garis[i - 1][0]), Y(garis[i - 1][1])); g.lineTo(X(garis[i][0]), Y(garis[i][1])); g.stroke(); }
  }

  // lubang: bibir patah, dasar batu dan tanah, sebagian tergenang
  for (const l of LUBANG[v]) {
    const a = l.r, b = l.r * l.pipih, ben = r() * 99, bentuk = (k: number, kasar: number) => { g.beginPath(); for (let i = 0; i < 40; i++) { const q = (i / 40) * 6.2832, m = k * (1 + kasar * (0.5 * Math.sin(q * 3 + ben) + 0.35 * Math.sin(q * 5 + ben * 2) + 0.3 * Math.sin(q * 11 + ben * 3))); g.lineTo(X(l.u + Math.cos(q) * a * m), Y(l.s + Math.sin(q) * b * m)); } g.closePath(); };
    buaya(l.u, l.s, a * 1.9, b * 2.1);
    bentuk(1.18, 0.2); g.fillStyle = 'rgba(150,143,130,0.55)'; g.fill();
    bentuk(1.03, 0.2); g.fillStyle = '#37342f'; g.fill();
    bentuk(0.93, 0.2); g.fillStyle = '#6d5a45'; g.fill(); g.save(); g.clip();
    const q = g.createRadialGradient(X(l.u), Y(l.s), 0, X(l.u), Y(l.s), a * sx); q.addColorStop(0, 'rgba(158,132,98,0.85)'); q.addColorStop(0.7, 'rgba(118,96,72,0.4)'); q.addColorStop(1, 'rgba(40,34,30,0.6)'); g.fillStyle = q; g.fillRect(X(l.u - a * 1.3), Y(l.s - b * 1.4), a * 2.6 * sx, b * 2.8 * sy);
    kerikil(Math.round(a * b * 900), () => { const w = r() * 6.283, d = Math.sqrt(r()); return [l.u + Math.cos(w) * a * d, l.s + Math.sin(w) * b * d]; }, 0.024, ['#9a958b', '#b5ad9d', '#78736c', '#c4b699', '#85705a']);
    g.restore();
    if (l.air) { bentuk(0.84, 0.16); g.fillStyle = '#4e4438'; g.fill(); bentuk(0.78, 0.16); g.fillStyle = '#566773'; g.fill(); } // kebiruan = tanda air bagi shader
    // batu lepas di sekelilingnya
    kerikil(Math.round(60 * a), () => { const w = r() * 6.283, d = 1.1 + r() * 1.1; return [l.u + Math.cos(w) * a * d, l.s + Math.sin(w) * b * d]; }, 0.016, ['#99948a', '#b3ab9b', '#6f6b65']);
  }
}

/** Butiran halus (merah) dan bercak lebar (hijau), diulang di koordinat dunia supaya aspal tetap kasar dilihat dari dekat. */
function butir() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', KANVAS)!, r = rng(33), img = g.createImageData(N, N), gel = (x: number, y: number, k: number, f: number) => Math.sin(((x * k) / N) * 6.2832 + f + 1.3 * Math.sin((y / N) * 6.2832 + f));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; img.data[i] = 128 + (r() - 0.5) * 90 + (r() < 0.06 ? (r() < 0.5 ? -60 : 60) : 0); img.data[i + 1] = 128 + 34 * (gel(x, y, 1, 0) * gel(y, x, 2, 2) + 0.6 * gel(x, y, 3, 4) * gel(y, x, 1, 1)) + (r() - 0.5) * 30; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  return t;
}

function bahanAspal() {
  const m = toon({ map: lukis(), transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), uButir = { value: butir() };
  m.onBeforeCompile = (s) => {
    s.uniforms.uButir = uButir; s.uniforms.uBasah = BASAH; seragamAir(s);
    s.vertexShader = 'attribute vec2 aMulut; varying vec2 vMulut; varying vec3 vDunia;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMulut = aMulut; vDunia = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = `varying vec3 vDunia; varying vec2 vMulut; uniform sampler2D uButir; uniform float uBasah; float cekung;\n${LANGIT_AIR}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 bt = texture2D(uButir, vDunia.xz * .9).rg, bj = texture2D(uButir, vDunia.zx * .043).rg;
      // di mulut gang, tepi rompalnya diganti cermin dari tengah jalan; batasnya melengkung dan tidak rata
      vec2 uvGang = vMapUv; uvGang.x -= sign(vMulut.y) * 2. * max(0., vMulut.x - 1.5) * ${(0.992 / (SETENGAH * 2) / KOLOM).toFixed(6)};
      float gang = abs(vMulut.y) < .001 ? 0. : smoothstep(.42, .56, abs(vMulut.y) + (bt.r - .5) * .2 + (bj.r - .5) * .2 - max(0., vMulut.x - 2.2) * .22);
      diffuseColor *= mix(texture2D(map, vMapUv), texture2D(map, uvGang), gang);
      float tepi = mix(abs(fract(vMapUv.x * ${KOLOM}.) - .5), abs(fract(uvGang.x * ${KOLOM}.) - .5), gang) * 2.;
      float genang = smoothstep(.012, .04, diffuseColor.b - diffuseColor.r);
      diffuseColor.rgb *= 1. + ((bt.r - .5) * .55 + (bj.g - .5) * .5) * (1. - genang);
      // basah: aspal menggelap, dan air berkumpul di tempat yang rendah
      if (uBasah > .002) { vec2 w = vDunia.xz; float c = sin(w.x * .62 + 1.9 * sin(w.y * .47)) * sin(w.y * .83 + 1.6 * sin(w.x * .39 + 1.)) + .42 * sin(w.x * 2.3 + w.y * 1.1) * sin(w.y * 2.9 - w.x * .7) + (bt.r - .5) * .5; cekung = clamp(smoothstep(.5, .62, c) + genang, 0., 1.) * uBasah; diffuseColor.rgb *= 1. - uBasah * (.36 + .2 * cekung); }
      // genangan memantulkan langit, makin landai makin terang
      vec3 arahMata = normalize(cameraPosition - vDunia); float pantul = pow(1. - max(arahMata.y, 0.), 3.);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .62, .78), genang * clamp(pantul * 1.1 + .08, 0., .75));
      // bahu tanahnya memudar ke tanah di bawahnya
      diffuseColor.a = 1. - smoothstep(.86, .985, tepi + (bj.r - .5) * .1 + (bt.r - .5) * .08);
      diffuseColor.a *= 1. - gang * smoothstep(2.86, 2.92, vMulut.x); // di balik kanstin kembali tanah`).replace('#include <opaque_fragment>', `
      if (uBasah > .002) { vec3 mataB = normalize(cameraPosition - vDunia); float landai = pow(1. - max(mataB.y, 0.), 3.); vec3 pR = reflect(-mataB, vec3(0., 1., 0.));
        // di dekat kaki langit yang terpantul sebenarnya rumah dan pohon, jadi lebih gelap dan tepinya naik turun
        float arahR = atan(pR.x, pR.z), benda = 1. - smoothstep(.0, .1, pR.y - .13 - .05 * sin(arahR * 23.) - .035 * sin(arahR * 61. + 1.)); outgoingLight = mix(outgoingLight, langitAir(pR) * mix(.78, .36, benda), uBasah * (1. - smoothstep(.86, .985, diffuseColor.a < .999 ? 1. - diffuseColor.a : 0.)) * clamp(landai * .34 + cekung * (.22 + .62 * landai), 0., .84)); }
      #include <opaque_fragment>`);
  };
  return m;
}
/** Zebra cross dengan cat yang sudah aus, paling parah di jalur roda. Saluran hijau = tebal catnya. */
function catZebra() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', KANVAS)!, r = rng(77); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const n = 6, lebar = W / (n * 2 - 1); for (let i = 0; i < n; i++) { g.fillStyle = `rgb(0,${205 + Math.floor(r() * 40)},0)`; g.fillRect(i * 2 * lebar, 5, lebar, H - 10); }
  // aus tipis merata, lalu goresan ban searah jalan, lalu serpihan yang lepas
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.35})`; const d = 1 + r() * 2.2; g.fillRect(r() * W, r() * H, d, d); }
  for (let i = 0; i < 520; i++) { const x = r() * W, u = Math.abs(x / W - 0.5) * 5, roda = Math.max(0, 1 - Math.abs(u - 1.35) / 0.7); if (r() > 0.15 + roda * 0.85) continue; g.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.3})`; g.fillRect(x, r() * H - 20, 1 + r() * 4, 20 + r() * 90); }
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() < 0.4 ? (r() < 0.5 ? 6 : H - 6) : r() * H, d = 1.5 + r() ** 3 * 9; g.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`; g.beginPath(); for (let k = 0; k < 9; k++) { const q = (k / 9) * 6.283, m = d * (0.5 + r()); g.lineTo(x + Math.cos(q) * m, y + Math.sin(q) * m); } g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,0.9)'; for (let i = 0; i < 16; i++) { let x = r() * W, y = r() * H; g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo((x += (r() - 0.3) * 22), (y += (r() - 0.5) * 24)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Gambar semua jalan aspal beserta zebra cross-nya. */
export function aspal(scene: THREE.Scene) {
  const mat = bahanAspal(), cat = toon({ color: 0xeee8d6, alphaMap: catZebra(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const pasang = (geo: THREE.BufferGeometry, m: THREE.Material, urut: number) => { const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.renderOrder = urut; q.name = 'aspal'; scene.add(q); };
  L.ASPAL.forEach(({ jalur: j, dari, sampai, y, zebra, utuh }, nomor) => {
    const potongan: THREE.BufferGeometry[] = [], kirim = () => { if (potongan.length) pasang(mergeGeometries(potongan.splice(0)), mat, -2); };
    for (let n = Math.floor(dari / UBIN); n * UBIN < sampai; n++) {
      const a = n * UBIN, q = ubin(nomor, n, utuh), kol = q.ragam % KOLOM, bar = Math.floor(q.ragam / KOLOM), s0 = Math.max(dari, a), s1 = Math.min(sampai, a + UBIN);
      const uv = (s: number, sisi: number): [number, number] => { const u = (q.cerminU ? -sisi : sisi) / SETENGAH / 2 + 0.5, t = (q.cerminS ? a + UBIN - s : s - a) / UBIN; return [(kol + 0.004 + u * 0.992) / KOLOM, 1 - (bar + 0.0015 + t * 0.997) / BARIS]; };
      const g = pita(j, s0, s1, lurus(j) ? 7 : 1, [[-SETENGAH, 0.008], [-ASPAL + 0.1, y], [ASPAL - 0.1, y], [SETENGAH, 0.008]], uv); g.deleteAttribute('color');
      // di mulut gang bahu tanahnya diganti aspal. Isi aMulut: jarak dari garis tengah ke arah gang, lalu kuatnya (tandanya = arah ubin)
      const gang = j === L.DESA ? L.MULUT.find((m) => m.sampai + 1 > s0 && m.dari - 1 < s1) : undefined, kuat = (s: number) => (gang ? Math.max(0, Math.min(1, Math.min(s - gang.dari, gang.sampai - s) / 1.2 + 0.35)) : 0);
      g.setAttribute('aMulut', pita(j, s0, s1, lurus(j) ? 7 : 1, [[-SETENGAH, 0.008], [-ASPAL + 0.1, y], [ASPAL - 0.1, y], [SETENGAH, 0.008]], (s, sisi) => [sisi * (gang?.sisi ?? 1), kuat(s) * (gang?.sisi ?? 1) * (q.cerminU ? -1 : 1)]).getAttribute('uv')); potongan.push(g);
      if (potongan.length === 4) kirim();
    }
    kirim();
    for (const s of zebra) { const h = ASPAL - 0.32, g = pita(j, s - 1.4, s + 1.4, 0.7, [[-h, y + 0.006], [h, y + 0.006]], (q, sisi) => [sisi / h / 2 + 0.5, (q - s) / 2.8 + 0.5]); g.deleteAttribute('color'); pasang(g, cat, -1); }
  });
}
const lurus = (j: Jalur) => j === L.RAYA;
