import type { GameState } from './state';
import type { Tempat, Tokoh } from './tokoh';

// Teman yang sedang diajak main, atau yang siang ini sedang di rumahnya. Menggeser kebiasaannya sehari-hari, tetapi kalah dari langkah misi. Tidak disimpan.
export interface Janji { hari: number; dari: number; sampai: number; /** null = di dalam rumah. */ di: Tempat | null }
export const JANJI = new Map<Tokoh, Janji>();
/** Tempatnya menurut janjinya; undefined = tidak ada janji. */
export const menurutJanji = (s: GameState, t: Tokoh): Tempat | null | undefined => { const j = JANJI.get(t); return j && j.hari === s.day && s.hour >= j.dari && s.hour < j.sampai ? j.di : undefined; };
