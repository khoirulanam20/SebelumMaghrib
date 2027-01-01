import * as THREE from 'three';
import { LAYER_RUANG, type Ruang } from '../world/ruang';
import { bahanLayar } from './sinar';

const KOSONG = 8;
/**
 * Buat semua shader selagi layar muat masih tampil, supaya tidak tersendat saat pertama kali sampai di suatu tempat atau masuk rumah.
 * Sasarannya bergambar 16 bit, sama dengan tempat Three.js menggambar dunia; kalau tidak, shader yang dibuat bukan yang dipakai.
 */
export async function siapkanShader(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, ruang: Ruang, tokoh: THREE.Object3D[]) {
  const sasaran = new THREE.WebGLRenderTarget(KOSONG, KOSONG, { type: THREE.HalfFloatType }), luar = camera.clone(), dalam = camera.clone(), { akar } = ruang, lama = renderer.getRenderTarget();
  luar.layers.set(0); dalam.layers.set(LAYER_RUANG); renderer.setRenderTarget(sasaran);
  const layar = new THREE.Scene(), g = new THREE.PlaneGeometry(); g.deleteAttribute('normal'); // sama dengan FullScreenQuad
   for (const m of bahanLayar) layar.add(new THREE.Mesh(g, m));
  const tunggu: Promise<unknown>[] = [renderer.compileAsync(scene, luar), renderer.compileAsync(layar, luar)], tampak = akar.visible, i = scene.children.indexOf(akar); akar.visible = true;
  // di dalam ruangan lampunya lain, jadi shadernya lain. Hanya isi ruangan dan tokohnya yang perlu
  for (const o of tokoh) tunggu.push(renderer.compileAsync(o, dalam, scene));
  // ruangannya dilepas sebentar: kalau tidak, lampunya terhitung dua kali
  scene.children.splice(i, 1); tunggu.push(renderer.compileAsync(akar, dalam, scene)); scene.children.splice(i, 0, akar);
  akar.visible = tampak; renderer.setRenderTarget(lama); await Promise.all(tunggu); sasaran.dispose();
}
