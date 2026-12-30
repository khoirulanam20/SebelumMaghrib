import { sfx } from '../core/audio';

export type Anak = Node | string;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = '', ...anak: Anak[]) {
  const e = document.createElement(tag); if (kelas) e.className = kelas; e.append(...anak); return e;
}
export function tombol(teks: Anak, klik: () => void, kelas = '') {
  const b = el('button', kelas, teks); b.type = 'button'; b.onclick = () => { sfx.blip(); klik(); }; return b;
}
