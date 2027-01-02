import * as THREE from 'three';
import { aturCahaya } from '../core/materials';
import { PLACES } from '../world/layout';
import { Cakrawala } from '../world/cakrawala';
import { EMAS, KILAU, LANGIT } from '../render/air';
import { LAYER_BAYANGAN } from '../render/bayangan';
import { aturKabut } from '../render/kabut';
import { hemat } from '../render/kualitas';
import { aturSinar } from '../render/sinar';
import { aturSorotLampu } from '../render/sorotLampu';
import { aturBasah } from '../render/air';
import { AWAN, KUBAH, aturSuasana } from '../render/suasana';
import { terangiDaun } from '../world/tumbuhan';

const KEY: [number, number, number, number, number, number][] = [
  // jam, langit atas, langit bawah, matahari, kuat matahari, ambient
  [0, 0x101a3e, 0x2b3a6b, 0x8fa8e8, 0.5, 0.95], [4.5, 0x162250, 0x3a4378, 0x8fa8e8, 0.5, 0.97], [5.2, 0x2c4788, 0xd88a84, 0xff9a70, 0.62, 1.05], [5.8, 0x477fc4, 0xffae78, 0xff9650, 1.5, 1.2], [6.6, 0x519fdc, 0xffd6a0, 0xffc282, 2.0, 1.38],
  [8, 0x3f9fe0, 0xd6ecf0, 0xffeac4, 2.12, 1.5], [9.5, 0x46a0dc, 0xdcebdc, 0xffdca8, 1.96, 1.52], [12, 0x2c8ce8, 0xbcecff, 0xffffff, 2.5, 1.34], [14.8, 0x449cd8, 0xe4e4cc, 0xffd490, 2.02, 1.5], [16.2, 0x4896da, 0xf0deb6, 0xffdca2, 2.15, 1.46], [17, 0x4a7ac4, 0xffb872, 0xffac5a, 2.15, 1.36],
  [17.6, 0x434f9e, 0xff8648, 0xff7c36, 1.8, 1.26], [18.1, 0x313a84, 0xe8605a, 0xff6a3c, 0.95, 1.16], [18.5, 0x1f2a62, 0x7d4a80, 0xb886b8, 0.6, 1.05], [19, 0x162050, 0x3f4278, 0x8fa8e8, 0.53, 1.0], [24, 0x101a3e, 0x2b3a6b, 0x8fa8e8, 0.5, 0.95],
];
const PUTIH = new THREE.Color(0xffffff), ABU = new THREE.Color(), HUJAN = 0.25;
/** Matahari di garis timur dan di garis barat (jam). Piringannya hilang di balik cakrawala tepat saat azan Magrib, 17.45. Malamnya giliran bulan menempuh jalur yang sama. */
const TERBIT = 5.45, TERBENAM = 18.1;
/** Tinggi sumber cahaya: sekitar 11 derajat saat terbit dan terbenam supaya bayangannya panjang, 50 derajat tengah hari supaya rumah, pagar, dan orang tetap punya bayangan yang jatuh menyamping. */
const TINGGI = [16, 30];
/** Jalur di langit, 0 = timur, 1 = barat, dan seterusnya di bawah tanah. Yang terlihat sedikit lebih rendah dari sumber cahayanya, supaya benar-benar menyentuh cakrawala. */
const jalur = (v: THREE.Vector3, t: number, selatan: number) => v.set(Math.cos(t * Math.PI) * 80, Math.sin(t * Math.PI) * 70 - 4, selatan).normalize();
/** Sisi teduh terkena biru langit; pantulan dari tanah hangat. Bedanya dengan matahari dibuat jauh, supaya gambarnya tidak datar. */
const BIRU = 0xa8d4f5, PANTUL = 0xffd59a, CAHAYA = { /** Pengali matahari, langit siang, langit malam. */ film: [1.22, 0.84, 1.05], biasa: [1.18, 0.8, 1] };
/** Jarak kabut mulai dan habis, dalam meter. */
const KABUT: [number, number] = [45, 430];
/** 1 = cahaya keemasan di sekitar matahari terbit dan terbenam, 0 = siang atau malam. */
const keemasan = (h: number) => { const s = THREE.MathUtils.smoothstep; return s(h, 4.7, 5.6) * (1 - s(h, 6.3, 8)) + s(h, 15.9, 17.4) * (1 - s(h, 18.1, 18.9)); };
export class Sky {
  sun = new THREE.DirectionalLight(0xffffff, 2.6); private hemi = new THREE.HemisphereLight(0xffffff, 0xc8a07a, 1.7);
  private u = LANGIT;
  /** Efek layar aktif, jadi benda bercahaya boleh lebih terang dari putih. */
  pendar = false; /** Tone mapping menyala, jadi cahayanya lebih kuat. */ film = true;
  /** 0 = siang, 1 = malam. */
  malam = 0; /** 0 = cerah, 1 = mendung, 1,25 = hujan deras. */ mendung = 0;
  /** Warna langit di dekat cakrawala. */
  get cakrawala() { return this.u.bot.value; }
  private dome: THREE.Mesh; private lamps: THREE.PointLight[] = []; /** Lampu di depan warung Mbah padam selama warungnya tutup. */ warungTutup = false; private lampuWarung = 1;
  /** Sebagian cahaya lampu terdekat dari Farel dipindah ke sorot yang membuat bayangan. Sorot cukup digambar sekali, sedangkan lampu bulat enam kali. */
  private sorot = new THREE.SpotLight(0xffdca0, 0, 26, 1.3, 0.55, 1.4); private milik = -1; private bagi = 0; private lalu = 0;
  private cakra: Cakrawala;
  constructor(private scene: THREE.Scene) {
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.035;
    Object.assign(this.sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(850, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...this.u, ...AWAN },
      vertexShader: 'varying vec3 vArah; void main(){ vArah = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position,1.)).xyww; gl_Position.z *= .999999; }',
      // alpha di atas 1 = berpendar, sama seperti bahan bercahaya di materials.ts
      fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 arah; uniform vec3 surya; uniform vec3 bulan; uniform float malam; varying vec3 vArah; ${EMAS} ${KUBAH}
        void main(){
          vec3 d = normalize(vArah); float s = dot(d, arah), b = dot(d, bulan), ufuk = smoothstep(-.005, .01, d.y);
          float piring = smoothstep(.99845, .99865, s) * ufuk, purnama = smoothstep(.99905, .99918, b) * malam;
          vec3 c = emasLangit(mix(bot, top, smoothstep(-.02, .5, d.y)), d);
          c += surya * (pow(max(s, 0.), 350.) * .3 + pow(max(s, 0.), 24.) * .12) * ufuk + vec3(.5, .6, .9) * pow(max(b, 0.), 500.) * .25 * malam;
          float tutup; c = langitSuasana(c, d, max(s, 0.), tutup); piring *= 1. - tutup * .55; purnama *= 1. - tutup * .55;
          c = mix(c, surya * 1.25, piring); c = mix(c, vec3(.95, .96, .88), purnama);
          gl_FragColor = vec4(c, 1. + piring * 1.4 + purnama * .5);
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.renderOrder = 900; /* paling akhir di kedalaman terjauh: yang tertutup rumah dan tanah tidak ikut dihitung */ this.cakra = new Cakrawala(scene, this.u);
    scene.fog = new THREE.Fog(0xffffff, ...KABUT);
    { const s = this.sorot; s.visible = false; s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 0.35; s.shadow.camera.layers.set(LAYER_BAYANGAN); s.shadow.bias = -0.002; s.shadow.normalBias = 0.04; s.shadow.autoUpdate = false; }
    scene.add(this.sorot, this.sorot.target, this.sun, this.sun.target, this.hemi, this.dome);
    for (const [x, y, z] of [[PLACES.warung.x, 2.6, PLACES.warung.z], [-22, 2.6, -37], [262, 3.2, -30], [244, 2.6, -47], [282, 2.6, -53]]) { const l = new THREE.PointLight(0xffdca0, 0, 26, 1.4); l.position.set(x, y, z); scene.add(l); this.lamps.push(l); }
  }
  /** Bayangan dari lampu terdekat saat malam. */
  bayanganLampu(ya: boolean) { this.sorot.visible = ya; this.bagi = 0; this.milik = -1; }
  /** Lampu yang diganti memudar dulu bayangannya, baru sorotnya pindah, jadi terangnya tidak berubah. */
  private aturSorot(p: THREE.Vector3) {
    const kini = performance.now() / 1000, dt = Math.min(0.1, kini - this.lalu), s = this.sorot; this.lalu = kini; if (!s.visible) return;
    let pilih = -1, dekat = 24; this.lamps.forEach((l, i) => { const d = Math.hypot(l.position.x - p.x, l.position.z - p.z) - (i === this.milik ? 1.5 : 0); if (l.intensity > 0.3 && d < dekat) { dekat = d; pilih = i; } });
    if (this.bagi <= 0 && pilih !== this.milik) { this.milik = pilih; const l = this.lamps[pilih]; if (l) { s.position.copy(l.position); s.target.position.set(l.position.x, 0, l.position.z); } }
    this.bagi = Math.max(0, Math.min(1, this.bagi + (pilih === this.milik && pilih >= 0 ? dt : -dt) * 1.5));
    const l = this.lamps[this.milik], kuat = l ? l.intensity * this.bagi * 0.75 : 0; s.intensity = kuat; if (l) l.intensity -= kuat; s.shadow.autoUpdate = kuat > 0;
  }
  /** Jarak pandang dalam meter untuk tingkat hemat; 0 = penuh. */
  pandang(n: number) { const f = this.scene.fog as THREE.Fog; f.near = n ? n * 0.4 : KABUT[0]; f.far = n || KABUT[1]; for (const l of this.lamps) l.visible = !n; }
  /** Ukuran peta bayangan (0 mematikannya), dan jangkauannya dari Farel dalam meter. */
  bayangan(n: number, luas: number) {
    const s = this.sun.shadow; this.sun.castShadow = n > 0;
    if (n && s.camera.right !== luas) { Object.assign(s.camera, { left: -luas, right: luas, top: luas, bottom: -luas }); s.camera.updateProjectionMatrix(); }
    if (n && s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
  }
  update(h: number, p: THREE.Vector3, hari = 1) {
    let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] <= h) i++;
    const a = KEY[i], b = KEY[i + 1], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
    const mix = (o: THREE.Color, k: 1 | 2 | 3) => o.set(a[k]).lerp(new THREE.Color(b[k]), t), num = (k: 4 | 5) => a[k] + (b[k] - a[k]) * t;
    mix(this.u.top.value, 1); mix(this.u.bot.value, 2); mix(this.sun.color, 3); this.sun.intensity = num(4); this.hemi.intensity = num(5);
    if (this.mendung > 0.001) { const k = this.mendung * Math.min(1, num(4) / 1.4), g = (o: THREE.Color, c: number, m: number) => o.lerp(ABU.set(c), k * m); g(this.u.top.value, 0x7f8d99, 0.8); g(this.u.bot.value, 0xb9c2c8, 0.8); g(this.sun.color, 0xe2e8ee, 0.7); this.sun.intensity *= 1 - 0.5 * k; this.hemi.intensity *= 1 - 0.1 * k; const b = Math.max(0, Math.min(1, (this.mendung - 1) / HUJAN)) * Math.min(1, num(4) / 1.4); if (b) { this.u.top.value.lerp(ABU.set(0x59636d), b * 0.75); this.u.bot.value.lerp(ABU.set(0x98a3aa), b * 0.75); this.sun.intensity *= 1 - 0.35 * b; this.hemi.intensity *= 1 - 0.1 * b; } }
    (this.scene.fog as THREE.Fog).color.copy(this.u.bot.value);
    const day = h > TERBIT && h < TERBENAM, siang = TERBENAM - TERBIT, lewat = (h - TERBENAM + 24) % 24, lintas = day ? (h - TERBIT) / siang : lewat / (24 - siang), ang = lintas * Math.PI, night = 1 - Math.min(1, Math.max(0, (num(4) - 0.5) / 1.3));
    // sorenya matahari bergeser sedikit, supaya terbenam tepat di celah antara kedua gunung besar
    const selatan = 38 - 22 * THREE.MathUtils.smoothstep(h, 14, 17) * (1 - THREE.MathUtils.smoothstep(h, 19, 21)), selatanBulan = 34;
    // dibulatkan ke texel supaya bayangan tidak bergetar
    const px = Math.round(p.x * 4) / 4, pz = Math.round(p.z * 4) / 4;
    this.sun.target.position.set(px, 0, pz); this.sun.position.set(px + Math.cos(ang) * 80, TINGGI[0] + Math.sin(ang) * TINGGI[1], pz + (day ? selatan : selatanBulan));
    this.dome.position.set(p.x, 0, p.z); this.malam = night;
    aturCahaya(night, this.pendar, performance.now() / 1000);
    // arah mendatar matahari dan bulan yang terlihat sama dengan arah bayangannya
    jalur(this.u.arah.value, day ? lintas : 1 + lintas, selatan); jalur(this.u.bulan.value, day ? 1 + lintas : lintas, selatanBulan); this.u.emas.value = keemasan(h) * (1 - Math.min(1, this.mendung) * 0.85); this.u.surya.value.copy(this.sun.color); this.u.malam.value = Math.max(0, night * 2 - 1); KILAU.value = Math.max(0, 1 - this.mendung * 1.1) * (day ? 1 - night : 0);
    aturKabut(h, performance.now() / 1000); this.cakra.update(h, night, hari, performance.now() / 1000, this.mendung);
    this.hemi.color.set(0xffffff).lerp(ABU.set(BIRU), 0.75 * (1 - night)).lerp(ABU.set(0x8ea6ff), night * 0.6).lerp(ABU.copy(this.u.bot.value).lerp(this.u.top.value, 0.35).lerp(PUTIH, 0.3), this.u.emas.value * 0.45);
    // pantulan dari tanah: makin tinggi matahari makin terang dan hangat, supaya dinding di bawah atap tidak gelap kebiruan
    this.hemi.groundColor.set(0xc8a07a).lerp(ABU.set(PANTUL), (day ? Math.sin(ang) : 0) * (1 - night) * (1 - 0.6 * Math.min(1, this.mendung)));
    const terang = this.film ? CAHAYA.film : CAHAYA.biasa; this.sun.intensity *= terang[0] * (1 + 0.4 * this.u.emas.value); this.hemi.intensity *= terang[1] + (terang[2] - terang[1]) * night;
    // suasana sinematik: matahari lebih kuat dan sisi teduhnya lebih dalam, paling terasa pagi dan sore
    const e = this.u.emas.value, kuat = hemat.suasana ? (1 - night) * (1 - 0.6 * Math.min(1, this.mendung)) : 0; this.sun.intensity *= 1 + (0.14 + 0.13 * e) * kuat; this.hemi.intensity *= 1 - (0.09 + 0.04 * e) * kuat;
    aturBasah((this.mendung - 1) / HUJAN, performance.now() / 1000);
    aturSuasana(h, night, this.mendung, hari, performance.now() / 1000); terangiDaun(hemat.suasana ? (this.film ? 1 : 0.5) : 0, 1 - night);
    // matahari dan bulan berganti tempat saat cahayanya sedang redup, jadi arah bayangan tidak terlihat meloncat
    const ganti = 1 - THREE.MathUtils.smoothstep(Math.min(Math.abs(h - TERBIT), Math.abs(h - TERBENAM)), 0.02, 0.35); this.hemi.intensity += this.sun.intensity * ganti * 0.3; this.sun.intensity *= 1 - ganti; aturSinar(this.u.emas.value * (1 - night * 0.6), this.sun);
    this.lampuWarung += (+!this.warungTutup - this.lampuWarung) * 0.06; this.lamps.forEach((l, k) => (l.intensity = night * (k > 1 ? 18 : 30) * (k ? 1 : this.lampuWarung))); aturSorotLampu(night, this.lampuWarung); this.aturSorot(p);
  }
}
