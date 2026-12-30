import * as THREE from 'three';

// Wajah dan pakaian digambar ke canvas, jadi pilihan baru cukup menambah fungsi gambar.
export type Mood = 'biasa' | 'senang' | 'kaget' | 'kesal';
export type Eyes = 'buka' | 'tutup';
export interface Outfit { skin: string; hair: string; shirt: 'raglan'; sleeve: string; body: string; pants: string; sandals: string; bag: string | null }
export const BUDI: Outfit = { skin: '#fab583', hair: '#4a3734', shirt: 'raglan', sleeve: '#cb3a37', body: '#f3ebe2', pants: '#6f6c48', sandals: '#3d63a6', bag: '#35508c' };

export function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
export function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  return t;
}

/** Wajah dalam satuan meter: x = kiri tokoh, y = tinggi. Kotaknya sama dengan UV kepala di budi.py. */
export function drawFace(o: Outfit, mood: Mood, eyes: Eyes, look = 0) {
  const S = 1024, [c, g] = canvas(S, S); paintFace(g, 0, 0, S, o, mood, eyes, look);
  return texture(c);
}
/** Ciri wajah warga. Tanpa ciri = wajah anak seperti Budi. */
export interface Features { skin: string; hair: string; eye?: number; lash?: boolean; moustache?: boolean; lines?: boolean; smirk?: boolean }
/** Gambar wajah di satu kotak kanvas berukuran S. */
export function paintFace(g: CanvasRenderingContext2D, x0: number, y0: number, S: number, o: Features, mood: Mood, eyes: Eyes, look = 0) {
  const k = S / 0.44, size = o.eye ?? 1;
  g.save(); g.beginPath(); g.rect(x0, y0, S, S); g.clip();
  g.fillStyle = o.skin; g.fillRect(x0, y0, S, S);
  g.setTransform(k, 0, 0, -k, x0 + S / 2, y0 + S * (1.25 / 0.44)); g.lineCap = g.lineJoin = 'round';
  const glow = (x: number, y: number, r: number, col: string) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, col.slice(0, 7) + '00');
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  for (const s of [-1, 1]) glow(s * 0.135, 0.925, 0.055, '#e8694f55');
  glow(0, 0.955, 0.03, '#e26a4a50');
  const ink = '#33211f', closed = eyes === 'tutup' || mood === 'senang' && eyes !== 'buka';
  for (const s of [-1, 1]) {
    const ex = s * 0.096, ey = 1.005;
    g.save(); g.translate(ex, ey); g.scale(size, size);
    if (o.lash) { g.strokeStyle = ink; g.lineWidth = 0.006; for (const [a, l] of closed ? [[-0.15, 0.016], [0.25, 0.015]] : [[0.42, 0.02], [0.78, 0.018]]) { const c = Math.cos(a), n = Math.sin(a), y = closed ? -0.004 : 0; g.beginPath(); g.moveTo(s * c * 0.05, y + n * 0.052); g.lineTo(s * (c * 0.05 + l), y + n * 0.052 + l * 0.7); g.stroke(); } }
    if (closed) {
      g.strokeStyle = ink; g.lineWidth = 0.0085; g.beginPath();
      if (mood === 'senang') g.ellipse(0, -0.016, 0.043, 0.032, 0, 0.35, Math.PI - 0.35); else g.ellipse(0, 0.012, 0.043, 0.03, 0, Math.PI + 0.3, -0.3);
      g.stroke();
    } else {
      const rx = mood === 'kaget' ? 0.06 : 0.058, ry = mood === 'kaget' ? 0.066 : 0.061, iris = mood === 'kaget' ? 0.86 : 1;
      const white = new Path2D(); white.ellipse(0, 0, rx, ry, 0, 0, 7);
      g.save(); g.clip(white);
      const w = g.createLinearGradient(0, ry, 0, -ry); w.addColorStop(0, '#d9cfcd'); w.addColorStop(0.4, '#fffdfa'); g.fillStyle = w; g.fillRect(-1, -1, 2, 2);
      const ix = -s * 0.006 + look * 0.014, iy = -0.002;
      const e = (r: number, r2: number, col: string | CanvasGradient, x = ix, y = iy) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r2, 0, 0, 7); g.fill(); };
      const br = g.createLinearGradient(0, 0.03, 0, -0.04); br.addColorStop(0, '#2b1613'); br.addColorStop(1, '#6b3a28');
      e(0.0345 * iris, 0.0405 * iris, '#24130f'); e(0.031 * iris, 0.037 * iris, br); e(0.0195 * iris, 0.024 * iris, '#170b0a');
      e(0.0095, 0.011, '#ffffff', ix + 0.012, iy + 0.017); e(0.004, 0.005, '#ffffffb0', ix - 0.012, iy - 0.018);
      if (mood === 'kesal') { g.fillStyle = o.skin; g.beginPath(); g.moveTo(-s * 0.08, -0.012); g.lineTo(s * 0.08, 0.034); g.lineTo(s * 0.08, 0.1); g.lineTo(-s * 0.08, 0.1); g.fill(); }
      g.restore();
      g.strokeStyle = ink; g.lineWidth = 0.0068; g.beginPath();
      if (mood === 'kesal') { g.moveTo(-s * 0.05, -0.004); g.lineTo(s * 0.053, 0.0255); } else g.ellipse(0, 0, rx, ry, 0, 0.22, Math.PI - 0.22);
      g.stroke();
      g.strokeStyle = '#a8573c60'; g.lineWidth = 0.003; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, Math.PI + 0.3, -0.3); g.stroke();
    }
    g.restore();
    // alis: tebal di tengah, meruncing di ujung
    const [inY, outY, arch] = { biasa: [1.092, 1.088, 0.024], senang: [1.1, 1.092, 0.03], kaget: [1.116, 1.094, 0.024], kesal: [1.05, 1.092, 0.004] }[mood];
    const x0 = s * 0.052, x1 = s * 0.142, mx = (x0 + x1) / 2, my = (inY + outY) / 2 + arch;
    g.fillStyle = o.hair; g.strokeStyle = o.hair; g.lineWidth = 0.006; g.beginPath(); g.moveTo(x0, inY - 0.005); g.quadraticCurveTo(mx, my + 0.012, x1, outY); g.quadraticCurveTo(mx, my - 0.02, x0, inY - 0.005); g.fill(); g.stroke();
  }
  if (o.lines) { // garis senyum dan kerut mata
    g.strokeStyle = '#8a4a3066'; g.lineWidth = 0.0035;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.052, 0.95); g.quadraticCurveTo(s * 0.078, 0.93, s * 0.074, 0.9); g.stroke(); g.beginPath(); g.moveTo(s * 0.06, 0.95); g.quadraticCurveTo(s * 0.1, 0.932, s * 0.135, 0.948); g.stroke(); }
  }
  // mulut
  const lip = '#8c3a2c', open = (w: number, top: number, bottom: number, y: number) => {
    const m = new Path2D(); m.moveTo(-w, y); m.quadraticCurveTo(0, y + top, w, y); m.bezierCurveTo(w * 0.8, y + bottom, -w * 0.8, y + bottom, -w, y); m.closePath();
    g.save(); g.clip(m); g.fillStyle = '#6d1f1f'; g.fillRect(-1, 0, 2, 2);
    g.fillStyle = '#dd6a5c'; g.beginPath(); g.ellipse(0, y + bottom * 0.86, w * 0.62, Math.abs(bottom) * 0.38, 0, 0, 7); g.fill();
    g.fillStyle = '#fffaf2'; g.beginPath(); g.ellipse(0, y + top * 0.5 + 0.004, w * 0.86, 0.0125, 0, 0, 7); g.fill(); g.restore();
    g.strokeStyle = lip; g.lineWidth = 0.004; g.stroke(m);
  };
  if (mood === 'biasa' && o.smirk) { g.strokeStyle = lip; g.lineWidth = 0.006; g.beginPath(); g.moveTo(-0.046, 0.9); g.quadraticCurveTo(0.006, 0.872, 0.05, 0.908); g.stroke(); }
  else if (mood === 'biasa') open(0.039, -0.014, -0.036, 0.908);
  else if (mood === 'senang') open(0.054, -0.014, -0.066, 0.914);
  else if (mood === 'kaget') open(0.034, 0.034, -0.05, 0.89);
  else { g.strokeStyle = lip; g.lineWidth = 0.0055; g.beginPath(); g.moveTo(-0.03, 0.884); g.quadraticCurveTo(0, 0.902, 0.03, 0.884); g.stroke(); }
  if (o.moustache) { g.fillStyle = o.hair; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.932); g.quadraticCurveTo(s * 0.03, 0.944, s * 0.062, 0.906); g.quadraticCurveTo(s * 0.034, 0.914, 0, 0.912); g.fill(); } }
  g.restore();
}

/** Atlas depan (kiri) dan belakang (kanan). Kotak UV sama dengan budi.py. */
function atlas(x0: number, x1: number, z0: number, z1: number, paint: (g: CanvasRenderingContext2D, front: boolean) => void) {
  const W = 1024, H = Math.round((W * (z1 - z0)) / (x1 - x0)), [c, g] = canvas(W * 2, H), k = W / (x1 - x0);
  for (const front of [true, false]) {
    g.save(); g.beginPath(); g.rect(front ? 0 : W, 0, W, H); g.clip();
    g.transform(k, 0, 0, -k, (front ? 0 : W) - x0 * k, z1 * k); g.lineCap = g.lineJoin = 'round';
    paint(g, front); g.restore();
  }
  return texture(c);
}
export const shade = (hex: string, m: number) => '#' + new THREE.Color(hex).multiplyScalar(m).getHexString();

export const drawShirt = (o: Outfit) => atlas(-0.26, 0.26, 0.45, 0.82, (g, front) => {
  g.fillStyle = o.body; g.fillRect(-1, 0, 2, 2);
  g.fillStyle = o.sleeve; g.beginPath(); g.ellipse(0, front ? 0.787 : 0.8, 0.082, 0.026, 0, 0, 7); g.fill();
  g.strokeStyle = shade(o.body, 0.72); g.lineWidth = 0.0018; g.beginPath(); g.moveTo(-0.2, 0.482); g.lineTo(0.2, 0.482); g.stroke();
  if (front) car(g, 0, 0.615, 0.093);
});
/** Lengan raglan diwarnai di shader dari jarak ke jahitan (UV kedua), jadi garisnya mulus dari segala arah. */
export function paintSleeves(mat: THREE.Material, o: Outfit) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSleeve = { value: new THREE.Color(o.sleeve) };
    s.vertexShader = 'attribute vec2 uv1; varying vec2 vSeam;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeam = vec2(uv1.x, 1. - uv1.y);');
    s.fragmentShader = 'uniform vec3 uSleeve; varying vec2 vSeam;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float fw = max(fwidth(vSeam.x), .0004), arm = smoothstep(-fw, fw, vSeam.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, uSleeve, arm);
      float line = 1. - smoothstep(.0008, .0008 + fw * 1.5, abs(vSeam.x)), hem = arm * (1. - smoothstep(.0008, .0008 + fw * 1.5, abs(vSeam.y - .108)));
      diffuseColor.rgb *= 1. - .3 * max(line, hem);`);
  };
}
function car(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.scale(r, r); const line = '#2f4a78'; g.strokeStyle = line; g.lineWidth = 0.055;
  const shape = (p: string, f: string) => { const q = new Path2D(p); g.fillStyle = f; g.fill(q); g.stroke(q); };
  shape('M-.62 .1 C-.6 .5 -.5 .68 -.2 .7 L.2 .7 C.45 .68 .55 .45 .6 .1 Z', '#f0b73f');
  shape('M-.48 .12 C-.46 .42 -.38 .55 -.2 .56 L-.06 .56 L-.06 .12 Z', '#a9d3ea'); shape('M.06 .12 L.06 .56 L.2 .56 C.36 .54 .42 .36 .46 .12 Z', '#a9d3ea');
  shape('M-.95 -.3 C-1 .02 -.92 .14 -.6 .14 L.6 .14 C.92 .12 1 .02 .97 -.3 C.96 -.4 .9 -.42 .8 -.42 L-.8 -.42 C-.9 -.42 -.95 -.4 -.95 -.3 Z', '#e8673a');
  g.lineWidth = 0.035; g.beginPath(); g.moveTo(0, 0.12); g.lineTo(0, -0.36); g.moveTo(0.1, -0.02); g.lineTo(0.2, -0.02); g.stroke(); g.lineWidth = 0.055;
  g.fillStyle = '#f7d774'; g.beginPath(); g.arc(0.86, -0.08, 0.07, 0, 7); g.fill(); g.stroke();
  for (const q of [-0.52, 0.52]) { g.fillStyle = '#4d7db8'; g.beginPath(); g.arc(q, -0.42, 0.25, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f3e6c8'; g.beginPath(); g.arc(q, -0.42, 0.1, 0, 7); g.fill(); g.stroke(); }
  g.restore();
}
export const drawPants = (o: Outfit) => atlas(-0.26, 0.26, 0.22, 0.52, (g, front) => {
  g.fillStyle = o.pants; g.fillRect(-1, 0, 2, 2); g.strokeStyle = shade(o.pants, 0.62); g.lineWidth = 0.002;
  const l = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  l(-0.2, 0.276, 0.2, 0.276); l(0, 0.5, 0, 0.36); l(-0.2, 0.452, 0.2, 0.452);
  for (const s of [-1, 1]) if (front) { g.beginPath(); g.moveTo(s * 0.085, 0.452); g.quadraticCurveTo(s * 0.1, 0.405, s * 0.155, 0.55); g.stroke(); }
    else l(s * 0.04, 0.42, s * 0.105, 0.42, s * 0.105, 0.36, s * 0.072, 0.345, s * 0.04, 0.36, s * 0.04, 0.42);
  if (front) { g.beginPath(); g.moveTo(0.024, 0.452); g.lineTo(0.024, 0.395); g.quadraticCurveTo(0.02, 0.376, 0, 0.372); g.stroke(); }
});

/** Serat rambut halus searah helai, dengan kilau lembut di tengah. */
export function drawHair(o: Outfit) {
  const S = 256, [c, g] = canvas(S, S); g.fillStyle = o.hair; g.fillRect(0, 0, S, S);
  const shine = g.createLinearGradient(0, S, 0, 0);
  for (const [t, a] of [[0, 0], [0.3, 0.02], [0.52, 0.13], [0.72, 0.03], [1, 0]]) shine.addColorStop(t, `rgba(255,214,186,${a})`);
  g.fillStyle = shine; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    const x = (i * 97.3) % S, dark = i % 3 !== 0;
    g.strokeStyle = dark ? 'rgba(20,8,8,.055)' : 'rgba(255,220,200,.03)'; g.lineWidth = 1.5 + (i % 4);
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke();
  }
  const t = texture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
