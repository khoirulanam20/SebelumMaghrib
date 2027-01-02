import * as THREE from 'three';
import { EMAS } from '../render/air';
import { hemat } from '../render/kualitas';
import { WARNA_UDARA } from '../render/suasana';

// Gunung dan awan. Semuanya mengikuti kamera, jadi selalu terasa jauh. Gunung satu draw call, awan satu draw call.
// Arah menurut mata angin sungguhan: 0 = utara (-z), 90 = timur (+x). Tingginya dilebihkan sekitar satu setengah kali supaya gagah.
interface Gunung { arah: number; jauh: number; tinggi: number; kaki: number; curam: number; benih: number; alur: number; /** Lebar kawah, dan condong bibirnya. */ kawah: number; miring: number; ruas: number }
const der = Math.PI / 180;
const GUNUNG: Gunung[] = [
  // yang besar dan lebar berlereng cekung, puncaknya kawah bergerigi yang satu sisinya lebih tinggi
  { arah: 234, jauh: 10, tinggi: 3.3, kaki: 8, curam: 2.15, benih: 3, alur: 17, kawah: 0.62, miring: 0.12, ruas: 120 },
  // kerucut yang lebih rapi, puncaknya sedikit terpancung
  { arah: 278, jauh: 13.5, tinggi: 3.15, kaki: 8, curam: 2.05, benih: 11, alur: 21, kawah: 0.42, miring: 0.025, ruas: 110 },
  // punggung panjang di barat laut, lalu gunung-gunung kecil di timur
  { arah: 301, jauh: 17, tinggi: 1.35, kaki: 6, curam: 1.25, benih: 5, alur: 9, kawah: 2.2, miring: 0.1, ruas: 60 }, { arah: 318, jauh: 19, tinggi: 1.15, kaki: 6, curam: 1.3, benih: 8, alur: 8, kawah: 2, miring: 0.12, ruas: 60 },
  { arah: 50, jauh: 18, tinggi: 1.5, kaki: 7, curam: 1.7, benih: 21, alur: 12, kawah: 0.9, miring: 0.14, ruas: 60 }, { arah: 101, jauh: 20, tinggi: 1.25, kaki: 5, curam: 1.7, benih: 25, alur: 9, kawah: 0.5, miring: 0.06, ruas: 50 },
  { arah: 116, jauh: 21, tinggi: 2.3, kaki: 9, curam: 1.8, benih: 31, alur: 13, kawah: 0.9, miring: 0.1, ruas: 60 }, { arah: 131, jauh: 24, tinggi: 2.2, kaki: 8, curam: 2.2, benih: 37, alur: 14, kawah: 0.3, miring: 0.05, ruas: 60 },
];
/** Tinggi lereng di jarak `r` dari puncak ke arah `f`. */
function lereng(g: Gunung, r: number, f: number) {
  const b = g.benih, bibir = g.kawah * (1 + 0.18 * Math.sin(f * 3 + b) + 0.1 * Math.sin(f * 7 + b * 2)), q = Math.max(r, bibir), u = Math.min(1, q / g.kaki);
  let h = g.tinggi * Math.pow(1 - u, g.curam) / Math.pow(1 - g.kawah / g.kaki, g.curam);
  h += g.tinggi * g.miring * Math.cos(f - b) * Math.min(1, r / bibir) /* rata di tengah kawah, kalau tidak ada tebing tegak di sana */ * Math.exp(-((r / (g.kawah * 2.2)) ** 2)) + g.tinggi * 0.016 * Math.sin(f * 11 + b * 3) * Math.exp(-(((r - bibir) / (g.kawah * 0.7)) ** 2));
  if (r < bibir) h -= g.tinggi * 0.07 * (1 - (r / bibir) ** 2);
  // alur air dari puncak ke kaki, makin ke bawah makin lebar dan berbelok
  const k = Math.sin(Math.PI * Math.min(1, u * 1.15) ** 0.6), belok = f + 0.12 * Math.sin(r * 1.7 + b);
  // punggung dan bahu yang bergelombang, supaya siluetnya tidak lurus seperti segitiga
  const bahu = k * (0.05 * Math.sin(r * 2.1 + b + 1.7 * Math.sin(f * 2 + b)) + 0.026 * Math.sin(r * 4.7 + f * 5 + b * 2));
  return Math.max(0, h + g.tinggi * bahu + g.tinggi * k * (0.034 * Math.sin(belok * g.alur + b) + 0.02 * Math.sin(belok * Math.round(g.alur * 2.3) + b * 1.7 + r) + 0.03 * Math.sin(belok * 4 + b * 0.7)) * (1 - u * 0.6));
}
/** Titik di gunung dilihat dari kampung: arah, jarak semu, dan tan sudut tingginya. Kedalamannya dimampatkan ke 600 sampai 790 m, urutannya tetap. */
const DEKAT = 600;
const semu = (x: number, h: number, z: number): [number, number, number] => { const d = Math.hypot(x, z), r = DEKAT + 190 * (1 - Math.exp(-Math.max(0, d - 2) / 14)); return [(x / d) * r, (h / d) * r, (z / d) * r]; };

const WARNA_LANGIT = `${EMAS} vec3 langit(vec3 d){ return emasLangit(mix(bot, top, smoothstep(-.02, .5, d.y)), d); }`;

function gunung(u: Record<string, THREE.IUniform>) {
  const pos: number[] = [], nor: number[] = [], isi: number[] = [], lamp: number[] = [], idx: number[] = [], /** Versi sederhana: titiknya sama, kotaknya empat kali lebih besar. */ kasar: number[] = [];
  const titik = (p: number[], n: THREE.Vector3, zona: number, redup: number, jenis: number, l: [number, number, number] = [0, 0, 0]) => { pos.push(...p); nor.push(n.x, n.y, n.z); isi.push(zona, redup, jenis); lamp.push(...l); return pos.length / 3 - 1; };
  const N = new THREE.Vector3(), atas = new THREE.Vector3(0, 1, 0);
  // perbukitan rendah melingkar di depan kaki gunung
  const m = 300, bukit = (a: number) => 0.022 + 0.011 * Math.sin(a * 3 + 1) + 0.008 * Math.sin(a * 7 + 2.3) + 0.004 * Math.sin(a * 17) + 0.0022 * Math.abs(Math.sin(a * 61)) + 0.0014 * Math.abs(Math.sin(a * 143));
  for (let i = 0; i <= m; i++) { const a = (i / m) * Math.PI * 2, x = Math.sin(a) * 592, z = -Math.cos(a) * 592, t = Math.max(0.012, bukit(a)); [-0.35, 0.004, t].forEach((y, k) => titik([x, y * 592, z], N.set(-x / 592, 1.2, -z / 592).normalize(), k / 2, 0.35, 1)); if (i) for (const k of [0, 1]) { const q = i * 3 + k, p = q - 3; idx.push(p, q, p + 1, q, q + 1, p + 1); } }
  const akhirBukit = idx.length;
  for (const g of GUNUNG) {
    const cx = Math.sin(g.arah * der) * g.jauh, cz = -Math.cos(g.arah * der) * g.jauh, hadap = Math.atan2(-cz, -cx), R = Math.round(g.ruas / 4), awal = pos.length / 3, redup = Math.min(1, (g.jauh - 9) / 12);
    // hanya sisi yang menghadap kampung, ditambah sedikit punggungnya
    for (let i = 0; i <= R; i++) for (let j = 0; j <= g.ruas; j++) {
      const r = g.kaki * (0.004 + 0.996 * (i / R) ** 1.55), f = hadap + (j / g.ruas - 0.5) * (g.kawah > 0.8 ? 6.2832 : 4.2) /* puncak yang lebar punggungnya ikut terlihat */, h = lereng(g, r, f), e = 0.05, dr = (lereng(g, r + e, f) - lereng(g, Math.max(0.01, r - e), f)) / (2 * e), df = (lereng(g, r, f + 0.02) - lereng(g, r, f - 0.02)) / (0.04 * Math.max(r, 0.15)), c = Math.cos(f), s = Math.sin(f);
      N.set(-(dr * c - df * s) * 1.5, 1, -(dr * s + df * c) * 1.5).normalize(); titik(semu(cx + c * r, h, cz + s * r), N, h / g.tinggi, redup, 0);
      if (i && j) { const q = awal + i * (g.ruas + 1) + j, p = q - g.ruas - 1; idx.push(p - 1, p, q - 1, p, q, q - 1); }
    }
    for (let i = 0; i < R; i += 2) for (let j = 2; j <= g.ruas; j += 2) { const p = awal + i * (g.ruas + 1) + j, q = awal + Math.min(R, i + 2) * (g.ruas + 1) + j; kasar.push(p - 2, p, q - 2, p, q, q - 2); }
  }
  const akhirGunung = idx.length;
  // lampu kampung di lereng bawah kedua gunung besar, berkumpul di beberapa tempat
  for (let k = 0; k < 64; k++) {
    const g = GUNUNG[k % 5 < 3 ? 0 : 1], a = (n: number) => { const v = Math.sin(k * 91.7 + n * 47.3) * 43758.5453; return v - Math.floor(v); }, kampung = Math.floor(a(1) * 6), hadap = Math.atan2(Math.cos(g.arah * der), -Math.sin(g.arah * der));
    const f = hadap + (kampung - 2.5) * 0.36 + (a(2) - 0.5) * 0.16, r = g.kaki * (0.5 + 0.045 * ((kampung * 5) % 4) + (a(3) - 0.5) * 0.05), x = Math.sin(g.arah * der) * g.jauh + Math.cos(f) * r, z = -Math.cos(g.arah * der) * g.jauh + Math.sin(f) * r, p = semu(x, lereng(g, r, f), z).map((v) => v * 0.985), s = 0.75 + a(4) * 0.6;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => titik(p, atas, a(5), 0, 2, [i * s, j * s, 0])); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('isi', new THREE.Float32BufferAttribute(isi, 3)); geo.setAttribute('lampu', new THREE.Float32BufferAttribute(lamp, 3)); const sederhana = [...idx.slice(0, akhirBukit), ...kasar, ...idx.slice(akhirGunung)]; geo.setIndex([...idx, ...sederhana]);
  const w = (h: number) => ({ value: new THREE.Color(h) });
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false, uniforms: { ...u, ladang: w(0x8fae58), hutan: w(0x3f7a4c), batu: w(0x8d8577), bukit: w(0x6a9a4e), lampuW: w(0xffc873) },
    vertexShader: `attribute vec3 isi; attribute vec3 lampu; uniform float malam; varying vec3 vN; varying vec3 vIsi; varying vec3 vArah;
      void main(){ vN = normal; vIsi = isi; vArah = position / length(position.xz);
        vec4 p = viewMatrix * vec4(position + cameraPosition, 1.); p.xy += lampu.xy * malam; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 arah; uniform vec3 surya; uniform vec3 bulan; uniform float malam; uniform float gelap; uniform float kabut;
      uniform vec3 ladang; uniform vec3 hutan; uniform vec3 batu; uniform vec3 bukit; uniform vec3 lampuW; varying vec3 vN; varying vec3 vIsi; varying vec3 vArah; uniform float suasana; ${WARNA_LANGIT} ${WARNA_UDARA}
      void main(){
        float t = vArah.y; vec3 d = normalize(vArah), l = langit(d);
        if (vIsi.z > 1.5) { gl_FragColor = vec4(lampuW * (.8 + .5 * vIsi.x), 1.6); }
        else {
          float a = atan(d.x, d.z), goyah = .035 * sin(a * 37.) + .025 * sin(a * 83. + vIsi.x * 9.), z = vIsi.x + goyah;
          // tiga lapis: ladang berteras, hutan, lalu batu di puncak
          vec3 c = mix(ladang * (.985 + .025 * sin(vIsi.x * 170. + .9 * sin(a * 9.))), hutan, smoothstep(.14, .4, z)); c = mix(c, batu, smoothstep(.55, .86, z));
          if (vIsi.z > .5) c = bukit;
          vec3 n = normalize(vN); float s = smoothstep(-.3, .95, dot(n, normalize(vec3(arah.x, max(arah.y, .25), arah.z)))), b = smoothstep(0., .8, dot(n, bulan));
          c *= mix(vec3(.5, .6, .78), vec3(1.02) + (surya - vec3(.6)) * .25, s) * mix(1., .24, gelap); c += vec3(.03, .045, .1) * b * malam;
          // sore dan pagi: lereng yang miring ke kiri dan ke kanan matahari dibedakan terangnya, jadi alur dan punggungnya terbaca walau mataharinya di belakang gunung
          float lekuk = dot(n, normalize(vec3(arah.z, 0., -arah.x) + vec3(0., .001, 0.))) * emas; c *= 1. + clamp(lekuk * 4., -.42, .5);
          // udara: makin jauh makin menyatu dengan langit, dan kaki gunung tenggelam dalam kabut
          float udara = vIsi.z > .5 ? .5 : .4 + .3 * vIsi.y; float kaki = smoothstep(-.004, vIsi.z > .5 ? .034 : mix(.13, .2, kabut), t); udara = 1. - (1. - udara) * kaki * (2. - kaki); 
          c = mix(c, l, clamp(udara + kabut * .12, 0., 1.)); c = mix(c, warnaUdara(bot, d, arah, surya, emas), suasana * emas * (.45 - .22 * min(1., abs(lekuk) * 4.))); gl_FragColor = vec4(c, 1.);
        }
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.name = 'gunung'; o.onBeforeRender = () => (hemat.aktif ? geo.setDrawRange(idx.length, sederhana.length) : geo.setDrawRange(0, idx.length)); return o;
}

// ---------- awan ----------
/** Jumlah tiap jenis. Topi puncak selalu paling depan, jadi tetap ada di grafis hemat. */
const TOPI = 2, SERAT = 6, GUMPAL = 12, BANYAK = TOPI + SERAT + GUMPAL;
function awan(u: Record<string, THREE.IUniform>) {
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const letak = new THREE.InstancedBufferAttribute(new Float32Array(BANYAK * 4), 4), sifat = new THREE.InstancedBufferAttribute(new Float32Array(BANYAK * 4), 4); geo.setAttribute('letak', letak); geo.setAttribute('sifat', sifat);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: `attribute vec4 letak; attribute vec4 sifat; uniform float t; uniform float topi; varying vec2 vP; flat varying vec4 vS; varying vec3 vD; varying float vSurya; uniform vec3 arah;
      void main(){ vP = position.xy; vS = sifat; float a = letak.x + sifat.z * t, e = letak.y; vec2 s = letak.zw * (sifat.x < .5 ? mix(.55, 1., topi) : 1.);
        vec3 d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)), k = vec3(cos(a), 0., sin(a)), y = cross(k, d); vec3 q = d + k * position.x * s.x + y * position.y * s.y; vD = normalize(q); vSurya = dot(vD, arah);
        gl_Position = projectionMatrix * viewMatrix * vec4(q * 575. + cameraPosition, 1.); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 surya; uniform vec3 arah; uniform vec3 cerah; uniform vec3 teduh; uniform float t; uniform float topi; varying vec2 vP; flat varying vec4 vS; varying vec3 vD; varying float vSurya; ${WARNA_LANGIT}
      float acak(float n){ return fract(sin(n) * 43758.5453); }
      float bising(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.; return mix(mix(acak(n), acak(n + 1.), f.x), mix(acak(n + 57.), acak(n + 58.), f.x), f.y); }
      void main(){
        float pekat, terang; float s = vS.y;
        if (vS.x < .5) { // topi puncak: dua lensa bertumpuk yang melengkung mengikuti gunung
          vec2 p = vP; p.y += p.x * p.x * .42; p.x += .05 * sin(t * .05 + s); float n = .1 * (bising(vec2(p.x * 3. + t * .03, s)) - .5);
          float a = 1. - length(vec2(p.x * 1.12, (p.y + .02 + n) * 2.5)), b = 1. - length(vec2(p.x * 1.7 + .12, (p.y - .3 + n) * 3.4));
          pekat = max(smoothstep(.0, .42, a), smoothstep(.0, .45, b) * .85) * mix(.45, .95, topi); terang = smoothstep(-.35, .35, p.y);
        } else if (vS.x < 1.5) { // serat tipis yang tinggi
          vec2 p = vP; p.y += .25 * sin(p.x * 1.6 + s); float n = bising(vec2(p.x * 2.2 + s + t * .012, p.y * 9. + s)) * .6 + bising(vec2(p.x * 5. + s, p.y * 21. - t * .01)) * .4;
          pekat = smoothstep(.38, .8, n) * smoothstep(1., .25, length(vP * vec2(1., 1.05))) * .55; terang = 1.;
        } else { // gumpalan berdasar rata
          float j = 0., atasnya = 0.; vec2 p = vP;
          for (int i = 0; i < 9; i++) { // enam gumpal di alas, tiga di atasnya; tepinya menyatu lembut
            float k = float(i), u = acak(s + k), v = acak(s * 1.3 + k * 2.1), naik = step(5.5, k), x = mix((k - 2.5) * .26 + (u - .5) * .12, (k - 7.) * .27 + (acak(s) - .5) * .4, naik), r = mix((.3 - abs(k - 2.5) * .045) * (.8 + .4 * v), .2 + .13 * v, naik) * (1. + .05 * sin(t * .045 + k * 2.3));
            vec2 c = vec2(x + .02 * sin(t * .06 + k * 1.7 + s), -.46 + r * .8 + naik * (.3 + .2 * u)); float q = exp((r - length(p - c)) / .045); j += q; atasnya += q * (p.y - c.y) / r; }
          pekat = smoothstep(-.005, .07, .045 * log(j + 1e-6)) * smoothstep(-.6, -.42, p.y + .02 * sin(p.x * 9. + s)) * .97; terang = smoothstep(-.5, .75, atasnya / max(j, 1e-6) * .7 + p.y * .7 + .1);
        }
        if (pekat < .004) discard;
        vec3 c = mix(teduh, cerah, terang) + surya * (pow(max(vSurya, 0.), 14.) * .22 + emas * (vSurya * .5 + .5) * mix(.3, .05, terang)); // saat terbit dan terbenam perut awannya yang menyala
        // yang rendah ikut tersaput udara di dekat cakrawala
        c = mix(langit(vD), c, smoothstep(.02, .3, vD.y) * .35 + .62); gl_FragColor = vec4(c, pekat * vS.w);
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = -1; o.name = 'awan';
  /** Susunan awan hari ini. Hari yang sama selalu sama. */
  const susun = (hari: number) => {
    let n = 0, k = 0; const a = () => { const v = Math.sin(hari * 127.1 + ++k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const taruh = (x: number, y: number, w: number, h: number, jenis: number, laju: number, pekat: number) => { letak.setXYZW(n, x, y, w, h); sifat.setXYZW(n++, jenis, a() * 90, laju, pekat); };
    for (const g of [GUNUNG[0], GUNUNG[1]]) { const e = Math.atan(g.tinggi / g.jauh); taruh(g.arah * der + (a() - 0.5) * 0.02, e + 0.002 + a() * 0.012, (g === GUNUNG[0] ? 0.15 : 0.1) * (0.85 + a() * 0.4), (g === GUNUNG[0] ? 0.05 : 0.038) * (0.85 + a() * 0.4), 0, 0, a() < 0.2 ? 0.35 : 1); }
    // jenis langitnya berbeda: kadang banyak gumpalan, kadang serat tipis
    const cerah = a(), putar = a() * 6.28;
    const urut = Array.from({ length: SERAT + GUMPAL }, (_, i) => (i % 3 === 0 ? 1 : 2)); let i1 = 0, i2 = 0;
    for (const j of urut) if (j === 1) { const i = i1++; taruh(putar + (i / SERAT) * 6.28 + a() * 0.7, 0.42 + a() * 0.55, 0.4 + a() * 0.35, 0.13 + a() * 0.12, 1, 0.0005 + a() * 0.0004, 0.35 + 0.65 * (1 - cerah)); }
      else { const i = i2++, w = 0.13 + a() * a() * 0.2; taruh(putar + 0.4 + (i / GUMPAL) * 6.28 + a() * 0.4, 0.3 + a() * 0.42, w, w * (0.62 + a() * 0.2), 2, 0.0009 + a() * 0.0008, i > 5 + cerah * 7 ? 0 : 1); }
    letak.needsUpdate = sifat.needsUpdate = true;
  };
  return { o, geo, susun };
}

export class Cakrawala {
  private a: ReturnType<typeof awan>; private hari = NaN; private t = 0;
  private u: Record<string, THREE.IUniform>;
  /** `langit` = warna dan arah matahari milik game/sky.ts, dipakai bersama. */
  constructor(scene: THREE.Scene, langit: Record<string, THREE.IUniform>) {
    this.u = { ...langit, gelap: { value: 0 }, kabut: { value: 0 }, topi: { value: 0 }, suasana: { value: 0 }, t: { value: 0 }, cerah: { value: new THREE.Color() }, teduh: { value: new THREE.Color() } };
    this.a = awan(this.u); this.a.susun((this.hari = 1)); scene.add(gunung(this.u), this.a.o);
  }
  /** `malam` dan `mendung` 0 sampai 1. */
  update(jam: number, malam: number, hari: number, kini: number, mendung = 0) {
    const u = this.u, s = THREE.MathUtils.smoothstep; if (hari !== this.hari) this.a.susun((this.hari = hari));
    this.a.geo.instanceCount = hemat.suasana ? TOPI : hemat.aktif ? 9 : BANYAK; /* awan tipis digambar di kubah langit */ u.suasana.value = hemat.suasana ? 1 : 0; this.t = kini; u.t.value = this.t; u.gelap.value = malam;
    u.kabut.value = 1 - s(jam, 6.5, 9.5) * (1 - s(jam, 17.5, 19.5) * 0.35); u.topi.value = 0.25 + 0.75 * s(jam, 7, 11.5) - 0.35 * s(jam, 15.5, 18);
    const bot = u.bot.value as THREE.Color, top = u.top.value as THREE.Color, k = 1 - malam;
    (u.cerah.value as THREE.Color).set(0xffffff).lerp(bot, 0.12 + malam * 0.6).multiplyScalar((0.5 + 0.5 * k) * (1 - 0.24 * mendung)); (u.teduh.value as THREE.Color).copy(top).lerp(bot, 0.55).lerp(PUTIH, 0.3 * k).multiplyScalar((0.55 + 0.4 * k) * (1 - 0.16 * mendung));
  }
}
const PUTIH = new THREE.Color(0xffffff);
