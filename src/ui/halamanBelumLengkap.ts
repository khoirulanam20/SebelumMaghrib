import './halamanBaru.css';
import { belumLengkap } from '../game/belumLengkap';
import type { GameState } from '../game/state';
import { el } from './elemen';

/** Halaman "Yang belum lengkap": berapa yang sudah, dan petunjuk untuk sisanya. */
export function halamanBelumLengkap(s: GameState): HTMLElement[] | null {
  const a = belumLengkap(s); if (!a.length) return null; const beres = a.every((q) => q.beres);
  return [...a.map((q) => el('article', `belum-lengkap${q.beres ? ' beres' : ''}`, el('h3', '', q.judul), el('small', '', q.hitung), ...q.kata.map((t) => el('p', 'tangan', t)))), ...(beres ? [el('article', '', el('p', 'tangan', 'Lengkap semua, sampai hari ini.'))] : [])];
}
