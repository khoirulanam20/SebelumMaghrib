import * as THREE from 'three';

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

/** Cahaya jendela dan lampu dari model: menambah terang hanya saat malam. */
export const nightMat = new THREE.MeshBasicMaterial({ color: 0, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });

/** Bahan untuk model GLB: warna dan tekstur dari Blender, pencahayaan dari game. */
const cache = new Map<string, THREE.MeshToonMaterial>();
export function softFrom(src: THREE.MeshStandardMaterial, vertexColors: boolean): THREE.MeshToonMaterial | THREE.MeshBasicMaterial {
  if (src.name === 'cahaya') return nightMat;
  const key = src.uuid + vertexColors;
  if (!cache.has(key)) cache.set(key, soft({ color: src.color, map: src.map, vertexColors, side: src.side }));
  return cache.get(key)!;
}
