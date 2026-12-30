import * as THREE from 'three';
import { nightMat } from '../core/materials';

const KEY: [number, number, number, number, number, number][] = [
  // jam, langit atas, langit bawah, matahari, kuat matahari, ambient
  [0, 0x101a3e, 0x2b3a6b, 0x8fa8e8, 0.5, 0.95], [5, 0x24386f, 0xe49a7b, 0xffb98a, 0.7, 1.1], [6.5, 0x5aaee0, 0xffe0b0, 0xffe0ae, 1.8, 1.45], [9, 0x3f9fe0, 0xc9ecfa, 0xfff1d4, 2.15, 1.5],
  [15, 0x3f9fe0, 0xc9ecfa, 0xffedc6, 2.15, 1.5], [17, 0x5b8fce, 0xffd08a, 0xffc27a, 2.05, 1.4], [18, 0x4a4b94, 0xff8a5c, 0xff8a4a, 1.4, 1.3], [19, 0x18224f, 0x51487f, 0x8fa8e8, 0.55, 1.0], [24, 0x101a3e, 0x2b3a6b, 0x8fa8e8, 0.5, 0.95],
];
export class Sky {
  sun = new THREE.DirectionalLight(0xffffff, 2.6); private hemi = new THREE.HemisphereLight(0xffffff, 0xb7c08a, 1.7);
  private u = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  private dome: THREE.Mesh; private lamps: THREE.PointLight[] = [];
  constructor(private scene: THREE.Scene, private w: { glowMat: THREE.MeshBasicMaterial; cloudMat: THREE.MeshBasicMaterial; mountainMats: THREE.MeshBasicMaterial[] }) {
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.09;
    Object.assign(this.sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(850, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-.02,.5,h)),1.);\n#include <colorspace_fragment>\n}',
    }));
    this.dome.renderOrder = -1;
    scene.fog = new THREE.Fog(0xffffff, 110, 520);
    scene.add(this.sun, this.sun.target, this.hemi, this.dome);
    for (const [x, y, z] of [[-5, 2.6, -8], [-22, 2.6, -37], [262, 7.5, -36], [246, 5, -44], [280, 5, -44]]) { const l = new THREE.PointLight(0xffdca0, 0, 26, 1.4); l.position.set(x, y, z); scene.add(l); this.lamps.push(l); }
  }
  /** Ukuran peta bayangan; 0 mematikan bayangan. */
  bayangan(n: number) {
    const s = this.sun.shadow; this.sun.castShadow = n > 0;
    if (n && s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; }
  }
  update(h: number, p: THREE.Vector3) {
    let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] <= h) i++;
    const a = KEY[i], b = KEY[i + 1], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
    const mix = (o: THREE.Color, k: 1 | 2 | 3) => o.set(a[k]).lerp(new THREE.Color(b[k]), t), num = (k: 4 | 5) => a[k] + (b[k] - a[k]) * t;
    mix(this.u.top.value, 1); mix(this.u.bot.value, 2); mix(this.sun.color, 3); this.sun.intensity = num(4); this.hemi.intensity = num(5);
    (this.scene.fog as THREE.Fog).color.copy(this.u.bot.value);
    const day = h > 5.5 && h < 18.7, ang = day ? ((h - 5.5) / 13.2) * Math.PI : 1.1, night = 1 - Math.min(1, Math.max(0, (num(4) - 0.5) / 1.3));
    // dibulatkan ke texel supaya bayangan tidak bergetar
    const px = Math.round(p.x * 4) / 4, pz = Math.round(p.z * 4) / 4;
    this.sun.target.position.set(px, 0, pz); this.sun.position.set(px + Math.cos(ang) * 80, 28 + Math.sin(ang) * 65, pz + 38);
    this.dome.position.set(p.x, 0, p.z);
    this.w.glowMat.color.setScalar(0.72 + night * 0.4); nightMat.color.setScalar(night * 0.85); nightMat.visible = night > 0.02;
    this.w.cloudMat.color.set(0xffffff).lerp(this.u.bot.value, 0.15 + night * 0.65);
    this.w.mountainMats.forEach((m, k) => m.color.set(k ? 0xa9cbe2 : 0x8fb7d6).lerp(this.u.bot.value, 0.15 + k * 0.2).multiplyScalar(1 - night * 0.45));
    this.hemi.color.set(0xffffff).lerp(new THREE.Color(0x8ea6ff), night * 0.6);
    this.lamps.forEach((l, k) => (l.intensity = k > 1 ? 26 : night * 30));
  }
}
