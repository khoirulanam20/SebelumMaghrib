// Tokoh game yang sebenarnya, dipasang di Node tanpa browser. Dipakai cek-badan.mjs dan cek-tembus.mjs.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'rolldown';

export const arg = (n, b) => { const i = process.argv.indexOf('--' + n); return i < 0 ? b : resolve(process.argv[i + 1]); };
const SRC = arg('src', resolve('src')), MODEL = arg('model', resolve('public/models'));
// kanvas tiruan: gambarnya tidak dipakai di sini
const kosong = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'canvas' ? null : kosong()), apply: () => kosong(), set: () => true });
Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, getContext: kosong, style: {} }), createElementNS: () => ({ style: {} }) }, Path2D: class { constructor() { return kosong(); } }, self: globalThis, ProgressEvent: class {}, localStorage: { getItem: () => null, setItem() {} } });
const nyata = globalThis.fetch;
globalThis.fetch = async (u, o) => { const p = String(u.url ?? u); return p.startsWith('http://lokal/models/') ? new Response(readFileSync(`${MODEL}/${p.split('/').pop()}`)) : nyata(u, o); };
const isi = ['core/assets', 'actors/kid', 'actors/villager', 'actors/warga', 'dev/lembarUji', 'game/aku', 'actors/gerak'].map((f) => `export * from ${JSON.stringify(`${SRC.replaceAll('\\', '/')}/${f}.ts`)};`).join('') + "export * as THREE from 'three';";
const { output } = await build({ write: false, logLevel: 'silent', input: 'uji', platform: 'node', resolve: { modules: [resolve('node_modules')] }, transform: { define: { 'import.meta.env': '({BASE_URL:"http://lokal/"})' } }, output: { codeSplitting: false }, plugins: [{ name: 'uji', resolveId: (i) => (i === 'uji' ? '\0uji' : null), load: (i) => (i === '\0uji' ? isi : null), transform: (k, i) => (i.replaceAll('\\', '/').endsWith('core/assets.ts') ? { code: k.replace(/const MODELS = \[[^\]]*\]/, "const MODELS = ['budi', 'warga']").replace(/^ *shareMaterials\(\[.*$/m, '') } : null) }] });
const sementara = mkdtempSync(join(tmpdir(), 'bocil-badan-')), berkas = join(sementara, 'uji.mjs'); writeFileSync(berkas, output[0].code);
export const M = await import(pathToFileURL(berkas).href), { THREE } = M; rmSync(sementara, { recursive: true, force: true });
await M.loadAssets(() => {});

export const TOKOH = { Farel: () => new M.Kid(), 'Farel rok': () => new M.Kid({ ...M.BAWAAN_AKU.perempuan }), Rangga: () => new M.Villager(M.WARGA.rangga), Nabila: () => new M.Villager(M.WARGA.nabila), Eko: () => new M.Villager(M.WARGA.eko), Yanto: () => new M.Villager(M.WARGA.yanto), Bidan: () => new M.Villager(M.WARGA.bidan), Mbah: () => new M.Villager(M.WARGA.mbah) };
/** Titik tiap bagian tubuh di dunia. */
export function bagian(o) {
  const out = []; o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh || !m.visible || !m.geometry.attributes.position.count) return; const g = m.geometry, n = g.attributes.position.count, p = new Float32Array(n * 3), v = new THREE.Vector3(), i = g.index?.array ?? Uint32Array.from({ length: n }, (_, k) => k), akhir = g.drawRange.count === Infinity ? i.length : g.drawRange.count;
    if (m.isSkinnedMesh) m.skeleton.update(); for (let k = 0; k < n; k++) { v.fromBufferAttribute(g.attributes.position, k); if (m.isSkinnedMesh) m.applyBoneTransform(k, v); v.applyMatrix4(m.matrixWorld).toArray(p, k * 3); }
    const warna = m.material.color?.getHex() ?? 0xffffff, tulang = m.isSkinnedMesh && m.skeleton.bones.map((b) => b.name), rangka = tulang && Array.from({ length: n }, (_, k) => { let b = 0, w = -1; for (let q = 0; q < 4; q++) { const x = g.attributes.skinWeight.getComponent(k, q); if (x > w) { w = x; b = g.attributes.skinIndex.getComponent(k, q); } } return tulang[b]; });
    let a = 0; for (const [nama, c] of g.userData.bagian ?? [[m.isSkinnedMesh ? m.name || 'tempelan' : 'benda', n]]) { const idx = []; for (let k = 0; k < akhir; k += 3) if (i[k] >= a && i[k] < a + c) idx.push(i[k] - a, i[k + 1] - a, i[k + 2] - a); out.push({ nama, warna, p: p.slice(a * 3, (a + c) * 3), i: Uint32Array.from(idx), tulang: rangka ? rangka.slice(a, a + c) : null }); a += c; }
  });
  return out;
}
