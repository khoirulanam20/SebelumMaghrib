import * as THREE from 'three';
import { mainkan, sfx } from '../../core/audio';
import { PLACES, terrainHeight } from '../../world/layout';
import { berdiri, bersihkan, rakit, silinder } from './benda';
import type { Buat, Kegiatan } from './jenis';
import { tangkap, tangkapan } from './tangkap';
import { MUAT } from '../state';
import { sedang } from '../misi';

const AIR = -0.12, ARAH = Math.PI / 2, BESAR = 0.55;
/** Mancing bareng Rizky: umpan goyang dulu, baru tenggelam. Menarik terlalu cepat membuat ikannya kabur. */
export const pancing: Buat = (d, usai) => {
  const p = d.player, h = d.hud, A = PLACES.mancing; if (p.riding) p.toggleBike(); p.teleport(A.x, A.z);
  let jx = A.x + 2; while (jx < A.x + 16 && terrainHeight(jx, A.z) > -0.55) jx += 0.25; jx += 1;
  const joran = rakit([[silinder(0.016, 0.005, 2.6, 0, 1.3, 0, 6), 0xb98f4a], [silinder(0.02, 0.02, 0.3, 0, 0.1, 0, 8), 0x5a3b2c]]), umpan = rakit([[new THREE.SphereGeometry(0.075, 12, 8), 0xe23f2f], [new THREE.SphereGeometry(0.06, 12, 8).translate(0, 0.05, 0), 0xfaf3e2]]);
  const tali = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf4efe6, transparent: true, opacity: 0.8 })); tali.frustumCulled = false;
  const riak = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  const ikan = tangkapan('ikan', 1.6); ikan.scale.setScalar(BESAR); ikan.visible = false; let simpan: Kegiatan | null = null; // sesudah ikannya sampai: dilepas dari kail lalu masuk plastik
  d.scene.add(joran, umpan, tali, riak, ikan);
  const ujung = new THREE.Vector3(), Q = new THREE.Vector3(jx, AIR, A.z); let fase: 'lempar' | 'tunggu' | 'goyang' | 'tarik' | 'dapat' = 'lempar', t = 0, sampai = 0.8, palsu = 0, coba = 0, denyut = 0;
  const pindah = (f: typeof fase, lama: number) => { fase = f; t = 0; sampai = lama; };
  const ulang = (kata: string) => { coba++; sfx.fail(); h.toast(kata, 2.4); if (coba === 1) h.gumam('Rizky', 'Kalau umpannya goyang, jangan langsung ditarik. Tunggu dulu.', 4.5); palsu = 0; pindah('lempar', 0.9); mainkan('plung', { vol: 0.6 }); };
  mainkan('plung', { vol: 0.6 });
  return {
    bebas: false,
    update(dt) {
      if (simpan) return simpan.update(dt);
      t += dt; denyut = Math.max(0, denyut - dt * 1.2); const tarik = d.input.hit('interaksi') && (t > 0.12 || fase === 'tarik');
      h.prompt(fase === 'dapat' ? null : fase === 'tarik' ? 'TARIK!' : 'Tarik pancing'); let y = AIR + Math.sin(t * 2.2) * 0.012;
      if (fase === 'lempar') { const k = Math.min(1, t / 0.7); umpan.position.set(A.x + 0.9 + (jx - A.x - 0.9) * k, 1.6 + (AIR - 1.6) * k + Math.sin(k * Math.PI) * 1.4, A.z); if (t > sampai) { denyut = 1; pindah('tunggu', 1.6 + Math.random() * 1.8); } return; }
      if (fase === 'tunggu') { if (tarik) return ulang('Belum ada ikannya. Lempar lagi'); if (t > sampai) { palsu++; denyut = 1; mainkan('plung', { vol: 0.25, laju: 1.4 }); pindah('goyang', 0.9); } }
      else if (fase === 'goyang') { y += Math.sin(t * 26) * 0.045; if (tarik) return ulang('Kecepetan! Ikannya baru nyium umpan'); if (t > sampai) { if (palsu >= 2 || (palsu && Math.random() < 0.4)) { denyut = 1; sfx.splash(); pindah('tarik', coba > 1 ? 1.8 : 1.2); } else pindah('tunggu', 0.9 + Math.random() * 1.4); } }
      else if (fase === 'tarik') { y = AIR - 0.3; if (tarik) { sfx.splash(); sfx.win(); ikan.visible = true; pindah('dapat', 0.95); h.prompt(null); } else if (t > sampai) return ulang('Yah, umpannya dimakan, ikannya pergi'); }
      else { const k = Math.min(1, t / 0.9); umpan.position.lerpVectors(Q, new THREE.Vector3(p.pos.x + 0.75, p.pos.y + 1.15, p.pos.z), k); umpan.position.y += Math.sin(k * Math.PI) * 1.3; ikan.position.copy(umpan.position); ikan.position.y -= 0.14; ikan.rotation.set(-1.35 + Math.sin(t * 22) * 0.35, 0.4, 0, 'YXZ');
        if (t > sampai) { // jorannya diletakkan, ikannya diambil dengan tangan
          if (sedang(d.s, 'temanPertama', 'pancing')) { d.s.ikan = Math.min(MUAT.ikan, d.s.ikan + 1); sfx.coin(); return usai(); } // ikan pertama: sisanya cutscene
          const penuh = d.s.ikan >= MUAT.ikan; ikan.visible = umpan.visible = tali.visible = riak.visible = false; joran.position.set(p.pos.x + 0.1, p.pos.y + 0.03, p.pos.z + 0.55); joran.rotation.set(0, 0.25, -Math.PI / 2 + 0.02);
          if (penuh) { h.toast(`Plastik ikannya penuh, isinya sudah ${MUAT.ikan}. Yang ini dilepas lagi.`, 3); sfx.splash(); return usai(); }
          simpan = tangkap(d, usai, { jenis: 'ikan', di: ikan.position.clone(), besar: BESAR, isi: d.s.ikan, kail: true, dapat: () => { d.s.ikan++; sfx.coin(); } });
        }
        return;
      }
      umpan.position.set(jx, y, A.z);
    },
    akhir(dt) {
      if (simpan) return simpan.akhir?.(dt);
      berdiri(p, A.x, A.z, ARAH); const naik = fase === 'dapat' ? 0.55 : fase === 'lempar' ? Math.sin(Math.min(1, t / 0.5) * Math.PI) * 0.6 : 0, k = p.char;
      k.lengan('R', -0.75 - naik, 0.02, -0.75, 0.3); k.lengan('L', -0.95 - naik, 0.02, -0.55, 0.45);
      k.genggam('R'); k.telapakTangan('R', joran.position); joran.rotation.set(0, 0, -1.02 + naik * 0.9); joran.updateMatrixWorld(); ujung.set(0, 2.6, 0).applyMatrix4(joran.matrixWorld);
      const a = tali.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 9; i++) { const u = i / 8; a.setXYZ(i, ujung.x + (umpan.position.x - ujung.x) * u, ujung.y + (umpan.position.y + 0.08 - ujung.y) * u - (fase === 'dapat' || fase === 'tarik' ? 0 : Math.sin(u * Math.PI) * 0.35), ujung.z + (umpan.position.z - ujung.z) * u); } a.needsUpdate = true;
      riak.visible = denyut > 0; riak.position.set(jx, AIR + 0.02, A.z); riak.scale.setScalar(0.15 + (1 - denyut) * 0.9); (riak.material as THREE.MeshBasicMaterial).opacity = denyut * 0.7;
    },
    get fov() { return simpan?.fov; },
    kamera(c, lihat, dt) { if (simpan) return simpan.kamera!(c, lihat, dt); const k = Math.min(1, dt * 3), m = fase === 'dapat' ? 0.15 : 0.55; c.position.lerp(new THREE.Vector3(A.x - 2.1, p.pos.y + 2, A.z - 2.5), k); lihat.lerp(new THREE.Vector3(A.x + (jx - A.x) * m, p.pos.y + 0.5, A.z), k); return true; },
    tutup() { simpan?.tutup(); h.prompt(null); tali.removeFromParent(); tali.geometry.dispose(); (tali.material as THREE.Material).dispose(); (riak.material as THREE.Material).dispose(); bersihkan(joran, umpan, riak, ikan); },
  };
};
