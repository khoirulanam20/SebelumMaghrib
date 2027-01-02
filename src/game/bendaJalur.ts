import * as THREE from 'three';
import { soft } from '../core/materials';

// Benda tangan untuk side quest menurut jalur.
let kaca: THREE.Material | null = null, pita: THREE.Material | null = null;
/** Kelereng yang dijepit jari, sedikit lebih besar dari aslinya supaya terlihat. */
function kelereng() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.021, 20, 14).translate(0, 0.016, 0), (kaca ??= new THREE.MeshStandardMaterial({ color: 0x5fb0c9, roughness: 0.12, metalness: 0.05 }))), isi = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0066, 8, 20).rotateY(0.6).translate(0, 0.016, 0), (pita ??= soft({ color: 0xe8a63a }))); m.add(isi); m.castShadow = true; return m;
}
export const BENDA_JALUR = { kelereng };
