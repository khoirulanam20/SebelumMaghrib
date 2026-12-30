import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/800.css';
import * as THREE from 'three';
import { Game } from './game/game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
// papan nama digambar ke canvas, jadi font harus siap dulu
await Promise.all(['600 20px "Baloo 2"', '800 20px "Baloo 2"'].map((f) => document.fonts.load(f))).catch(() => {});
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const game = new Game(canvas);
const resize = () => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight, false);
  game.camera.aspect = innerWidth / innerHeight; game.camera.updateProjectionMatrix();
};
addEventListener('resize', resize); resize();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  game.step(Math.min(0.05, Math.max(0.001, (now - last) / 1000))); last = now;
  renderer.render(game.scene, game.camera);
});
if (import.meta.env.DEV) Object.assign(window, { game, renderer });
