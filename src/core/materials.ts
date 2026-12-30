import * as THREE from 'three';

/** Kanvas untuk tekstur dilukis di memori biasa, bukan di kartu grafis. Di sebagian HP Android isi kanvas kartu grafis bisa hilang sebelum sempat disalin, dan bendanya jadi hitam. */
export const KANVAS: CanvasRenderingContext2DSettings = { willReadFrequently: true };

// Gradasi lembut: sisi gelap tidak pernah hitam, dan peralihannya halus seperti di gambar desain.
const N = 64, data = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const t = Math.max(0, Math.min(1, (i / (N - 1) - 0.34) / 0.5));
  data[i] = 255 * (0.3 + 0.7 * t * t * (3 - 2 * t));
}
const ramp = new THREE.DataTexture(data, N, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
ramp.needsUpdate = true;

export const soft = (p: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ gradientMap: ramp, ...p });

/**
 * Bahan bercahaya. Alpha di atas 1 menandai seberapa kuat titik itu berpendar (render/efek.ts), jadi dinding putih seterang apa pun tidak ikut berpendar.
 * Tanpa efek layar, alpha itu terpotong menjadi 1 dan tidak berpengaruh.
 */
class BahanCahaya extends THREE.MeshBasicMaterial {
  readonly pendar = { value: 0 };
  onBeforeCompile = (s: THREE.WebGLProgramParametersWithUniforms) => {
    s.uniforms.uPendar = this.pendar;
    s.fragmentShader = 'uniform float uPendar;\n' + s.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
      float pendar = uPendar;
      #ifdef USE_FOG
        pendar *= 1. - fogFactor;
      #endif
      #ifdef OPAQUE
        gl_FragColor.a = 1. + pendar;
      #else
        gl_FragColor.a = pendar * max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      #endif`);
  };
  customProgramCacheKey() { return 'cahaya'; }
}
/** Cahaya jendela dan lampu dari model: menambah terang hanya saat malam. */
export const nightMat = new BahanCahaya({ color: 0, vertexColors: true, transparent: true, depthWrite: false, fog: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });

/** jendela dan jalan menyala saat malam; lampu, api, dan layar menyala terus. */
export type Cahaya = 'jendela' | 'jalan' | 'lampu' | 'api' | 'layar';
const lampu = () => new BahanCahaya({ vertexColors: true });
export const cahaya: Record<Cahaya, BahanCahaya> = { jendela: lampu(), jalan: lampu(), lampu: lampu(), api: lampu(), layar: lampu() };

/** `malam` 0 sampai 1. `efek` = efek layar aktif; tanpa itu terangnya dijaga supaya warnanya tidak menjadi putih rata. `t` dalam detik, untuk kedipan api. */
export function aturCahaya(malam: number, efek: boolean, t: number) {
  const atur = (m: BahanCahaya, terang: number, pendar: number) => { m.color.setScalar(terang); m.pendar.value = pendar; };
  const kedip = 0.86 + 0.09 * Math.sin(t * 9.1) + 0.07 * Math.sin(t * 14.7 + 1.3);
  atur(nightMat, malam * (efek ? 0.92 : 0.85), malam * 1.8); nightMat.visible = malam > 0.02;
  atur(cahaya.jendela, 0.72 + malam * (efek ? 0.45 : 0.4), malam * 1.1);
  atur(cahaya.jalan, 0.55 + malam * 0.7, malam * 2.5);
  atur(cahaya.lampu, efek ? 1.05 : 0.9, 0.35);
  atur(cahaya.api, (efek ? 1.35 : 1.1) * kedip, 2 * kedip);
  atur(cahaya.layar, efek ? 1.1 : 0.95, 0.7);
}

/** Kaca jendela dilihat dari dalam ruangan. Warnanya mengikuti langit (world/ruang.ts). */
export const kacaRuang = new THREE.MeshBasicMaterial({ color: 0xcfe6f0, fog: false });

/** Bahan untuk model GLB: warna dan tekstur dari Blender, pencahayaan dari game. */
const cache = new Map<string, THREE.MeshToonMaterial>();
export function softFrom(src: THREE.MeshStandardMaterial, vertexColors: boolean): THREE.MeshToonMaterial | THREE.MeshBasicMaterial {
  if (src.name === 'cahaya') return nightMat;
  if (src.name === 'kaca_ruang') return kacaRuang;
  if (src.name === 'lampu_ruang') return cahaya.jendela;
  const key = src.uuid + vertexColors;
  if (!cache.has(key)) cache.set(key, soft({ color: src.color, map: src.map, vertexColors, side: src.side }));
  return cache.get(key)!;
}
