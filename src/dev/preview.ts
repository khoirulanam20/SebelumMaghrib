import * as THREE from 'three';
import { Kid } from '../actors/kid';
import { GAYA, Sepeda } from '../actors/sepeda';
import type { Pose } from '../actors/character';
import { model, partOf, type ModelName } from '../core/assets';
import { softFrom } from '../core/materials';
import { Villager } from '../actors/villager';
import { WARGA, type WargaName } from '../actors/warga';
import { Critter, type CritterName } from '../actors/critter';

/** Lembar pratinjau: ?pratinjau=budi&pose=lari&t=1.2&ekspresi=senang&naik=40 (kamera dari atas), ?pratinjau=udin,siti,ibu (nama di warga.ts, dipisah koma, dari sudut &sudut=30), ?pratinjau=kucing&pose=diam,jalan, atau ?pratinjau=kampung&benda=rumah. Lembar uji badan: ?pratinjau=lembar (lihat lembar.ts). Tambahkan &urut=0.04&jumlah=8 untuk melihat gerakan berurutan dari samping. Hanya saat pengembangan. */
export function preview(renderer: THREE.WebGLRenderer, q: URLSearchParams) {
  if (q.get('pratinjau') === 'kendaraan') return void import('./kendaraan').then((m) => m.kendaraan(renderer, q));
  if (q.get('pratinjau') === 'lembar') return void import('./lembar').then((m) => m.lembar(renderer, q));
  const name = q.get('pratinjau')!, scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4ece6);
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.75); sun.position.set(-3, 6, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xe2c9b8, 1.45));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.receiveShadow = true; scene.add(floor);
  const poses = (q.get('pose') ?? 'diam').split(',') as Pose[], moods = q.get('ekspresi')?.split(',') as Kid['mood'][] | undefined;
  const time = Number(q.get('t') ?? 0.4), zoom = Number(q.get('zoom') ?? 1), at = q.get('y'), names = name.split(','), kid = name === 'budi', folk = names[0] in WARGA, pet = ['jago', 'babon', 'kucing'].includes(names[0]);
  const many = Math.max(poses.length, moods?.length ?? 0, names.length);
  const urut = Number(q.get('urut') ?? 0), angles = urut ? Array<number>(Number(q.get('jumlah') ?? 8)).fill(Number(q.get('sudut') ?? 90)) : q.get('sudut')?.split(',').map(Number) ?? (many > 1 ? Array<number>(many).fill(30) : [0, 45, 90, 180]);
  const items: THREE.Object3D[] = []; let H = 1.5, lebar = 0;
  angles.forEach((a, i) => {
    let o: THREE.Object3D;
    if (pet) {
      const c = new Critter(names[i % names.length] as CritterName), walk = poses[i % poses.length] === 'jalan' ? 1 : 0; o = c.root; H = 0.62;
      if (c.j.ekor1) c.cat(1 - walk, walk, time * 6, time); else if (poses[i % poses.length] === 'masak') { c.j.badan.set(0.42); c.j.kepala.set(1.15); c.j.kakiL.set(-0.42); c.j.kakiR.set(-0.42); } else { c.j.kakiL.set(walk * 0.45); c.j.kakiR.set(-walk * 0.45); }
    } else if (kid || folk) {
      const k = kid ? new Kid() : new Villager(WARGA[names[i % names.length] as WargaName]); Object.assign(k, { t: 0.5 }); const pose = poses[i % poses.length]; if (moods && k instanceof Kid) k.mood = moods[i % moods.length];
      if (folk) H = 1.9;
      const speed = (q.has('laju') ? Number(q.get('laju')) : 0) || (q.has('berhenti') ? 0 : 1) && ({ lari: 6.2, jalan: folk ? 1.4 : 2.4, sepeda: 5 }[pose as string] ?? 0);
      const sepeda = pose === 'sepeda' && k instanceof Kid ? new Sepeda(GAYA[(q.get('gaya')?.split(',') ?? ['farel'])[i % (q.get('gaya')?.split(',').length ?? 1)] as keyof typeof GAYA], { ukuran: (q.get('ukuran') ?? 'sedang') as 'sedang' }) : null; sepeda?.naik(); if (sepeda) k.dudukan = sepeda.dudukan;
      for (let n = 0; n < Math.round((time + i * urut) * 60); n++) { if (pose !== 'sepeda') k.root.position.z += speed / 60; sepeda?.update(1 / 60, { laju: speed, kayuh: speed > 0, ngebut: speed > 9, setir: Number(q.get('setir') ?? 0), miring: Number(q.get('miring') ?? 0), berhenti: q.has('berhenti'), tanahKiri: 0 }); if (sepeda) k.root.rotation.copy(sepeda.root.rotation); k.update(1 / 60, pose, speed); }
      k.root.position.z = 0;
      o = k.root; if (sepeda) { o = new THREE.Group(); o.add(k.root, sepeda.root); lebar = 1.45; }
    } else {
      o = model(q.has('benda') ? partOf(q.get('benda')!)! : (name as ModelName), q.get('benda') ?? undefined);
      o.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) { m.material = softFrom(m.material as THREE.MeshStandardMaterial, !!m.geometry.attributes.color); m.castShadow = m.receiveShadow = true; } });
      H = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).length();
      Object.assign(sun.shadow.camera, { left: -H * 3, right: H * 3, top: H * 3, bottom: -H * 3 }); sun.shadow.camera.far = 80; sun.position.set(-12, 24, 20);
    }
    o.rotation.y = (a * Math.PI) / 180; items.push(o); scene.add(o);
  });
  const gap = lebar ? lebar : kid ? 0.86 : folk ? 0.95 : H * 1.1;
  items.forEach((o, i) => (o.position.x = (i - (angles.length - 1) / 2) * gap));
  const cam = new THREE.OrthographicCamera(); const up = (Number(q.get('naik') ?? 0) * Math.PI) / 180, H0 = () => (at ? Number(at) : H * 0.46);
  cam.position.set(0, H0() + Math.sin(up) * 20, Math.cos(up) * 20); cam.lookAt(0, H0(), 0);
  const draw = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    const w = (gap * angles.length) / zoom, h = (w * innerHeight) / innerWidth;
    Object.assign(cam, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2, near: 0, far: 50 });
    cam.updateProjectionMatrix(); renderer.render(scene, cam);
  };
  addEventListener('resize', draw); draw();
}
