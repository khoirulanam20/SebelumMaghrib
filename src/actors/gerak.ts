// Gerakan badan untuk cutscene, sebagai data. Tanpa Three.js. Dipasang di atas pose biasa oleh Rig.lakon().
// Sudut dalam radian: x negatif = lengan ke depan atau ke atas, z positif = menjauh dari badan.

/** Satu lengan: [ayun, putar, buka, siku, siku ke samping]. */
export type Lengan = [x: number, y: number, z: number, siku: number, dalam: number];
type Tiga = [x: number, y: number, z: number];
export interface Sikap {
  pinggul?: Tiga; dada?: Tiga; leher?: Tiga; L?: Lengan; R?: Lengan;
  /** 0 = berdiri, 1 = jongkok penuh. */ jongkok?: number; /** Loncat kecil (m). */ naik?: number;
  /** Kaki terangkat: [paha, lutut]. */ kakiL?: [number, number]; kakiR?: [number, number]; /** 1 = duduk di tanah dengan lutut ditekuk ke depan. */ duduk?: number;
}
export interface Klip { lama: number; ulang?: boolean; kunci: [t: number, s: Sikap][] }

/** Letak tiap angka di larik lakon. */
export const N = { pinggul: 0, dada: 3, leher: 6, L: 9, bL: 14, R: 15, bR: 20, jongkok: 21, naik: 22, kakiL: 23, kakiR: 25, geser: 27, duduk: 28 } as const;
export const PANJANG = 29;

const NOL: Sikap = {};
/** Dada dan kepala condong bersama, dengan kepala sedikit melawan supaya tatapannya tidak jatuh. */
const tolak: Lengan = [-0.75, 0, 0.5, -1.25, -0.2], pinggang: Lengan = [0.45, 0.75, 0.75, -1.75, -0.35], lipatL: Lengan = [-0.72, 0, 0.12, -1.5, -1.15], lipatR: Lengan = [-0.62, 0, 0.12, -1.5, -1.2];
const gimbot: Lengan = [-0.4, 0, 0.06, -1.35, -0.95], lutut: Lengan = [-0.95, 0, 0.12, -0.2, -0.1], tali: Lengan = [-0.35, 0, 0.3, -2.15, -0.35];
export const KLIP = {
  // ---------- mengiringi bicara ----------
  bicaraA: { lama: 1.7, kunci: [[0, NOL], [0.35, { R: [-0.55, 0, 0.32, -1.25, 0.15], dada: [0.03, 0.08, 0] }], [0.75, { R: [-0.7, 0, 0.5, -0.95, 0.35], dada: [0.05, 0.1, 0.02], leher: [0.05, 0, 0.05] }], [1.2, { R: [-0.5, 0, 0.3, -1.15, 0.1] }], [1.7, NOL]] },
  bicaraB: { lama: 1.9, kunci: [[0, NOL], [0.4, { L: [-0.5, 0, 0.3, -1.2, 0.1], dada: [0.02, -0.1, -0.02] }], [0.9, { L: [-0.72, 0, 0.55, -0.9, 0.3], dada: [0.05, -0.08, 0], leher: [0.04, 0, -0.05] }], [1.4, { L: [-0.45, 0, 0.3, -1.1, 0] }], [1.9, NOL]] },
  bicaraC: { lama: 2, kunci: [[0, NOL], [0.4, { L: [-0.45, 0, 0.3, -1.15, 0.15], R: [-0.45, 0, 0.3, -1.15, 0.15] }], [0.9, { L: [-0.6, 0, 0.55, -0.85, 0.4], R: [-0.6, 0, 0.55, -0.85, 0.4], dada: [-0.03, 0, 0], leher: [0, 0, 0.06] }], [1.5, { L: [-0.4, 0, 0.3, -1.1, 0.1], R: [-0.4, 0, 0.3, -1.1, 0.1] }], [2, NOL]] },
  // ---------- cara jalan Farel menurut rasa senangnya ----------
  /** Dua lompatan kecil sambil berjalan. */
  jingkrak: { lama: 1.15, kunci: [[0, NOL], [0.12, { jongkok: 0.1 }], [0.32, { naik: 0.1, kakiL: [-0.35, 0.6], dada: [-0.06, 0, 0], leher: [-0.06, 0, 0.06] }], [0.55, { jongkok: 0.1 }], [0.75, { naik: 0.1, kakiR: [-0.35, 0.6], dada: [-0.06, 0, 0], leher: [-0.06, 0, -0.06] }], [0.95, { jongkok: 0.06 }], [1.15, NOL]] },
  murung: { lama: 3.2, ulang: true, kunci: [[0, { dada: [0.15, 0, 0], leher: [0.34, 0, 0] }], [1.6, { dada: [0.19, 0, 0], leher: [0.4, 0, 0.04] }], [3.2, { dada: [0.15, 0, 0], leher: [0.34, 0, 0] }]] },
  /** Kakinya mengenai kerikil sekitar detik 0,28. */
  sepakKerikil: { lama: 0.75, kunci: [[0, { dada: [0.15, 0, 0], leher: [0.36, 0, 0] }], [0.15, { dada: [0.17, 0, 0], leher: [0.42, 0, 0], kakiR: [0.35, 0.6] }], [0.32, { dada: [0.12, 0, 0], leher: [0.42, 0, 0], kakiR: [-0.65, 0.1] }], [0.75, { dada: [0.15, 0, 0], leher: [0.34, 0, 0] }]] },
  // ---------- gerakan khusus ----------
  tunjuk: { lama: 1.9, kunci: [[0, NOL], [0.15, { R: [-0.5, 0, 0.25, -1.7, 0], dada: [-0.06, -0.15, 0] }], [0.38, { R: [-1.45, 0, 0.08, -0.08, 0], dada: [0.14, 0.24, 0], leher: [-0.08, 0, 0] }], [1.5, { R: [-1.38, 0, 0.1, -0.12, 0], dada: [0.12, 0.22, 0] }], [1.9, NOL]] },
  /** Jempol menunjuk ke belakang bahu. */
  tunjukBelakang: { lama: 1.8, kunci: [[0, NOL], [0.35, { R: [-0.75, 0, 0.75, -2.15, 0.3], dada: [-0.03, -0.12, 0] }], [0.55, { R: [-0.55, 0, 0.95, -2.3, 0.45], dada: [-0.05, -0.2, 0.03] }], [1.3, { R: [-0.6, 0, 0.9, -2.25, 0.4], dada: [-0.04, -0.17, 0.02] }], [1.8, NOL]] },
  tunjukDada: { lama: 1.7, kunci: [[0, NOL], [0.35, { R: [-0.7, 0, 0.3, -2, -0.85], dada: [-0.1, 0.05, 0], leher: [-0.05, 0, 0] }], [1.2, { R: [-0.66, 0, 0.32, -2.02, -0.85], dada: [-0.08, 0.04, 0] }], [1.7, NOL]] },
  tertawa: { lama: 1.05, ulang: true, kunci: [[0, { L: [-0.45, 0, 0.1, -1.6, -0.9], R: [-0.4, 0, 0.35, -1.3, -0.2], dada: [0.3, 0, 0.04], leher: [0.1, 0, 0] }], [0.18, { L: [-0.5, 0, 0.12, -1.65, -0.9], R: [-0.6, 0, 0.45, -1.1, 0], dada: [0.17, 0, 0.02], leher: [-0.12, 0, 0], naik: 0.015 }], [0.36, { L: [-0.45, 0, 0.1, -1.6, -0.9], R: [-0.4, 0, 0.35, -1.3, -0.2], dada: [0.28, 0, -0.02], leher: [0, 0, 0.05] }], [0.55, { L: [-0.5, 0, 0.12, -1.65, -0.9], R: [-0.65, 0, 0.5, -1, 0], dada: [-0.12, 0, -0.03], leher: [-0.32, 0, 0], naik: 0.02 }], [0.8, { L: [-0.5, 0, 0.12, -1.65, -0.9], R: [-0.6, 0, 0.45, -1.1, 0], dada: [-0.16, 0, 0.02], leher: [-0.34, 0, 0.04] }], [1.05, { L: [-0.45, 0, 0.1, -1.6, -0.9], R: [-0.4, 0, 0.35, -1.3, -0.2], dada: [0.3, 0, 0.04], leher: [0.1, 0, 0] }]] },
  sorak: { lama: 0.7, ulang: true, kunci: [[0, { L: [-2.2, 0, 0.5, -0.7, 0], R: [-2.2, 0, 0.5, -0.7, 0], jongkok: 0.08 }], [0.32, { L: [-2.75, 0, 0.45, -0.2, 0], R: [-2.75, 0, 0.45, -0.2, 0], naik: 0.07, dada: [-0.08, 0, 0] }], [0.7, { L: [-2.2, 0, 0.5, -0.7, 0], R: [-2.2, 0, 0.5, -0.7, 0], jongkok: 0.08 }]] },
  /** Menirukan tendangan yang sandalnya lepas. */
  tiruTendang: { lama: 1.35, kunci: [[0, NOL], [0.22, { kakiL: [0.5, 0.9], dada: [0.12, 0.15, 0], L: [-0.6, 0, 0.6, -0.4, 0], R: [0.5, 0, 0.6, -0.4, 0] }], [0.42, { kakiL: [-1.15, 0.15], dada: [-0.24, -0.1, 0], leher: [-0.1, 0, 0], L: [0.4, 0, 0.9, -0.3, 0], R: [-0.7, 0, 0.9, -0.3, 0] }], [0.7, { kakiL: [-0.95, 0.35], dada: [-0.2, 0, 0], L: [0.3, 0, 0.8, -0.3, 0], R: [-0.5, 0, 0.8, -0.3, 0] }], [1, { dada: [0.05, 0, 0] }], [1.35, NOL]] },
  garuk: { lama: 1.9, kunci: [[0, NOL], [0.35, { R: [-2.35, 0, 0.55, -1.95, -0.1], dada: [0.08, 0, 0.04], leher: [0.14, 0, -0.1] }], [0.55, { R: [-2.45, 0, 0.55, -2.05, -0.1], dada: [0.08, 0, 0.04], leher: [0.14, 0, -0.14] }], [0.75, { R: [-2.35, 0, 0.55, -1.9, -0.1], dada: [0.08, 0, 0.04], leher: [0.14, 0, -0.1] }], [0.95, { R: [-2.45, 0, 0.55, -2.05, -0.1], dada: [0.08, 0, 0.04], leher: [0.14, 0, -0.14] }], [1.35, { R: [-2.35, 0, 0.55, -1.95, -0.1], dada: [0.08, 0, 0.04], leher: [0.12, 0, -0.1] }], [1.9, NOL]] },
  tunduk: { lama: 1, ulang: true, kunci: [[0, { dada: [0.15, 0, 0], leher: [0.38, 0, 0], L: [-0.12, 0, 0.02, -0.55, -0.6], R: [-0.12, 0, 0.02, -0.55, -0.6] }], [1, { dada: [0.15, 0, 0], leher: [0.38, 0, 0], L: [-0.12, 0, 0.02, -0.55, -0.6], R: [-0.12, 0, 0.02, -0.55, -0.6] }]] },
  angguk: { lama: 0.95, kunci: [[0, NOL], [0.2, { leher: [0.28, 0, 0], dada: [0.04, 0, 0] }], [0.42, { leher: [-0.05, 0, 0] }], [0.62, { leher: [0.2, 0, 0] }], [0.95, NOL]] },
  geleng: { lama: 1.2, kunci: [[0, NOL], [0.2, { leher: [0.04, 0.35, 0] }], [0.46, { leher: [0.04, -0.35, 0] }], [0.72, { leher: [0.04, 0.28, 0] }], [0.95, { leher: [0.02, -0.15, 0] }], [1.2, NOL]] },
  /** Mengelus lengan yang baru kena. */
  elusLengan: { lama: 2, kunci: [[0, NOL], [0.3, { L: [-0.5, 0, 0.1, -1.35, -0.7], R: [-0.75, 0, -0.1, -1.35, -1], dada: [0.1, 0.1, 0], leher: [0.24, 0.3, 0] }], [0.65, { L: [-0.5, 0, 0.1, -1.35, -0.7], R: [-0.45, 0, -0.1, -1.1, -1.05], dada: [0.1, 0.12, 0], leher: [0.24, 0.3, 0] }], [1, { L: [-0.5, 0, 0.1, -1.35, -0.7], R: [-0.75, 0, -0.1, -1.35, -1], dada: [0.1, 0.1, 0], leher: [0.24, 0.3, 0] }], [1.45, { L: [-0.5, 0, 0.1, -1.35, -0.7], R: [-0.45, 0, -0.1, -1.1, -1.05], dada: [0.08, 0.1, 0], leher: [0.2, 0.25, 0] }], [2, NOL]] },
  lipatTangan: { lama: 1, ulang: true, kunci: [[0, { L: lipatL, R: lipatR, dada: [-0.03, 0, 0] }], [1, { L: lipatL, R: lipatR, dada: [-0.03, 0, 0] }]] },
  pinggang: { lama: 1, ulang: true, kunci: [[0, { L: pinggang, R: pinggang, dada: [-0.08, 0, 0] }], [1, { L: pinggang, R: pinggang, dada: [-0.08, 0, 0] }]] },
  /** Mundur karena digertak: dua tangan di depan dada. */
  kecut: { lama: 1.5, kunci: [[0, NOL], [0.22, { L: tolak, R: tolak, dada: [-0.2, 0, 0], leher: [0.12, 0, 0], jongkok: 0.1 }], [0.9, { L: tolak, R: tolak, dada: [-0.12, 0, 0], leher: [0.12, 0, 0], jongkok: 0.05 }], [1.5, NOL]] },
  kaget: { lama: 1.1, kunci: [[0, NOL], [0.14, { L: [-0.9, 0, 1, -0.9, 0], R: [-0.9, 0, 1, -0.9, 0], dada: [-0.18, 0, 0], leher: [-0.12, 0, 0], naik: 0.03 }], [0.7, { L: [-0.6, 0, 0.7, -0.9, 0], R: [-0.6, 0, 0.7, -0.9, 0], dada: [-0.1, 0, 0] }], [1.1, NOL]] },
  /** Berjinjit satu kaki karena yang kiri telanjang. */
  engklek: { lama: 0.5, ulang: true, kunci: [[0, { kakiL: [-0.45, 1.05], L: [-0.25, 0, 0.75, -0.4, 0], R: [-0.25, 0, 0.75, -0.4, 0], dada: [0.08, 0, -0.05] }], [0.22, { kakiL: [-0.5, 1.15], L: [-0.4, 0, 0.95, -0.3, 0], R: [-0.4, 0, 0.95, -0.3, 0], naik: 0.075, dada: [0.05, 0, -0.03] }], [0.5, { kakiL: [-0.45, 1.05], L: [-0.25, 0, 0.75, -0.4, 0], R: [-0.25, 0, 0.75, -0.4, 0], dada: [0.08, 0, -0.05] }]] },
  /** Kaki kiri masuk ke sandal lagi, lalu dientakkan. */
  pakaiSandal: { lama: 1.1, kunci: [[0, NOL], [0.25, { kakiL: [-0.6, 0.7], dada: [0.2, 0, 0], leher: [0.15, 0, 0], L: [-0.2, 0, 0.5, -0.4, 0], R: [-0.2, 0, 0.5, -0.4, 0] }], [0.42, { kakiL: [-0.35, 0.3], dada: [0.2, 0, 0], leher: [0.15, 0, 0] }], [0.62, { kakiL: [-0.45, 0.75], dada: [0.1, 0, 0] }], [0.78, NOL], [1.1, NOL]] },
  jongkok: { lama: 1, ulang: true, kunci: [[0, { jongkok: 1, dada: [0.35, 0, 0], leher: [0.1, 0, 0], L: [-0.75, 0, 0.1, -0.85, -0.3] }], [1, { jongkok: 1, dada: [0.35, 0, 0], leher: [0.1, 0, 0], L: [-0.75, 0, 0.1, -0.85, -0.3] }]] },
  /** Jongkok sambil membungkuk untuk memungut. */
  pungut: { lama: 1, ulang: true, kunci: [[0, { jongkok: 1, dada: [0.62, -0.12, 0], leher: [-0.1, 0, 0], L: [-0.75, 0, 0.1, -0.85, -0.3] }], [1, { jongkok: 1, dada: [0.62, -0.12, 0], leher: [-0.1, 0, 0], L: [-0.75, 0, 0.1, -0.85, -0.3] }]] },
  /** Menendang bola dengan kaki kiri. Kakinya mengenai bola sekitar detik 0,15. */
  tendang: { lama: 0.55, kunci: [[0, { kakiL: [0.5, 1.1], dada: [0.1, 0.14, 0], L: [-0.5, 0, 0.5, -0.4, 0], R: [0.45, 0, 0.5, -0.4, 0] }], [0.06, { kakiL: [0.6, 1.1], dada: [0.1, 0.16, 0], L: [-0.6, 0, 0.6, -0.4, 0], R: [0.5, 0, 0.6, -0.4, 0] }], [0.13, { kakiL: [-1.1, 0.1], dada: [-0.2, -0.12, 0], L: [0.4, 0, 0.7, -0.3, 0], R: [-0.7, 0, 0.7, -0.3, 0] }], [0.32, { kakiL: [-0.9, 0.3], dada: [-0.15, 0, 0], L: [0.3, 0, 0.6, -0.3, 0], R: [-0.5, 0, 0.6, -0.3, 0] }], [0.55, NOL]] },
  /** Lemparan ke dalam: bola diangkat dari bawah ke atas kepala, lalu dilempar dua tangan. Lepas di detik 0,92. */
  lemparDalam: { lama: 1.35, kunci: [[0, { jongkok: 0.5, dada: [0.4, 0, 0], L: [-0.8, 0, -0.08, -0.5, -0.2], R: [-0.8, 0, -0.08, -0.5, -0.2] }], [0.45, { dada: [-0.12, 0, 0], leher: [-0.05, 0, 0], L: [-2.6, 0, 0.05, -0.75, -0.15], R: [-2.6, 0, 0.05, -0.75, -0.15] }], [0.72, { dada: [-0.24, 0, 0], leher: [-0.05, 0, 0], L: [-2.9, 0, 0.05, -1, -0.15], R: [-2.9, 0, 0.05, -1, -0.15] }], [0.95, { dada: [0.2, 0, 0], leher: [-0.1, 0, 0], L: [-1.9, 0, 0.05, -0.15, -0.1], R: [-1.9, 0, 0.05, -0.15, -0.1], naik: 0.02 }], [1.35, NOL]] },
  /** Melempar pelan dari bawah. */
  lempar: { lama: 1, kunci: [[0, { R: [-0.35, 0, 0.12, -0.7, 0] }], [0.28, { R: [0.55, 0, 0.12, -0.25, 0], dada: [0.1, -0.12, 0] }], [0.5, { R: [-1.15, 0, 0.1, -0.2, 0], dada: [0.02, 0.12, 0] }], [0.7, { R: [-1.05, 0, 0.12, -0.35, 0] }], [1, NOL]] },
  lambai: { lama: 1.6, kunci: [[0, NOL], [0.3, { R: [-2.5, 0, 0.5, -0.5, -0.3] }], [0.5, { R: [-2.5, 0, 0.5, -0.5, 0.35] }], [0.72, { R: [-2.5, 0, 0.5, -0.5, -0.3] }], [0.94, { R: [-2.5, 0, 0.5, -0.5, 0.35] }], [1.2, { R: [-2.5, 0, 0.5, -0.6, -0.1] }], [1.6, NOL]] },
  angkatBahu: { lama: 1.2, kunci: [[0, NOL], [0.3, { L: [-0.35, 0, 0.6, -1.35, 0.75], R: [-0.35, 0, 0.6, -1.35, 0.75], leher: [0.05, 0, 0.14], naik: 0.012 }], [0.75, { L: [-0.35, 0, 0.6, -1.3, 0.75], R: [-0.35, 0, 0.6, -1.3, 0.75], leher: [0.05, 0, 0.14] }], [1.2, NOL]] },
  /** Condong ke samping untuk berbisik. */
  bisik: { lama: 1, ulang: true, kunci: [[0, { dada: [0.1, 0, 0.14], leher: [0.08, 0, 0.1], R: [-1.2, 0, 0.1, -2.15, -0.45] }], [1, { dada: [0.1, 0, 0.14], leher: [0.08, 0, 0.1], R: [-1.2, 0, 0.1, -2.15, -0.45] }]] },
  /** Dua tangan terbuka lebar: selamat datang. */
  rentang: { lama: 2.4, kunci: [[0, NOL], [0.45, { L: [-0.55, 0, 1.15, -0.45, 0.2], R: [-0.55, 0, 1.15, -0.45, 0.2], dada: [-0.12, 0, 0], leher: [-0.08, 0, 0] }], [1.6, { L: [-0.5, 0, 1.05, -0.5, 0.25], R: [-0.5, 0, 1.05, -0.5, 0.25], dada: [-0.1, 0.06, 0], leher: [-0.05, 0, 0.05] }], [2.4, NOL]] },
  /** Memamerkan barang di tangan kanan. */
  pamer: { lama: 1, ulang: true, kunci: [[0, { R: [-1.15, 0, 0.18, -0.95, -0.1], dada: [0.06, 0.12, 0] }], [0.5, { R: [-1.22, 0, 0.2, -0.9, -0.05], dada: [0.07, 0.14, 0] }], [1, { R: [-1.15, 0, 0.18, -0.95, -0.1], dada: [0.06, 0.12, 0] }]] },
  /** Menarik barangnya ke dada, menjauh dari orang lain. */
  lindungi: { lama: 1, ulang: true, kunci: [[0, { R: [-0.55, 0, 0.1, -2.05, -0.75], L: [-0.75, 0, 0.15, -1.6, -0.95], dada: [0.05, -0.38, 0], leher: [0.02, 0.2, 0] }], [1, { R: [-0.55, 0, 0.1, -2.05, -0.75], L: [-0.75, 0, 0.15, -1.6, -0.95], dada: [0.05, -0.38, 0], leher: [0.02, 0.2, 0] }]] },
  /** Bahu kanan maju supaya tangannya sampai ke bahu orang di depannya. */
  tepuk: { lama: 1, ulang: true, kunci: [[0, { dada: [0.12, 0.42, 0], leher: [-0.08, -0.25, 0] }], [1, { dada: [0.12, 0.42, 0], leher: [-0.08, -0.25, 0] }]] },
  /** Dua jari di mulut. */
  siul: { lama: 1.35, kunci: [[0, NOL], [0.3, { R: [-1.25, 0, 0.2, -2.25, -0.55], dada: [-0.08, 0, 0], leher: [-0.1, 0, 0] }], [1, { R: [-1.25, 0, 0.2, -2.25, -0.55], dada: [0.04, 0, 0], leher: [0.02, 0, 0] }], [1.35, NOL]] },
  /** Condong ke depan, bicara pelan. */
  rahasia: { lama: 1.6, ulang: true, kunci: [[0, { dada: [0.2, 0, 0], leher: [-0.05, 0, 0.04], R: [-0.6, 0, 0.25, -1.4, 0] }], [0.8, { dada: [0.23, 0, 0.02], leher: [-0.05, 0, -0.03], R: [-0.75, 0, 0.35, -1.15, 0.15] }], [1.6, { dada: [0.2, 0, 0], leher: [-0.05, 0, 0.04], R: [-0.6, 0, 0.25, -1.4, 0] }]] },
  // ---------- hari 1 ----------
  /** Main gimbot dengan dua tangan. */
  mainGimbot: { lama: 1, ulang: true, kunci: [[0, { L: gimbot, R: gimbot, leher: [0.34, 0, 0], dada: [0.06, 0, 0] }], [1, { L: gimbot, R: gimbot, leher: [0.34, 0, 0], dada: [0.06, 0, 0] }]] },
  /** Mengetuk-ngetuk gimbot yang mati. */
  ketukGimbot: { lama: 1.5, kunci: [[0, { L: gimbot, R: gimbot, leher: [0.36, 0, 0] }], [0.22, { L: gimbot, R: [-0.6, 0, 0.12, -1.6, -0.8], leher: [0.38, 0, 0.05] }], [0.34, { L: gimbot, R: gimbot, leher: [0.42, 0, 0.05] }], [0.56, { L: gimbot, R: [-0.6, 0, 0.12, -1.6, -0.8], leher: [0.38, 0, -0.05] }], [0.68, { L: gimbot, R: gimbot, leher: [0.42, 0, -0.05] }], [0.9, { L: gimbot, R: [-0.65, 0, 0.12, -1.65, -0.8], leher: [0.38, 0, 0] }], [1.02, { L: gimbot, R: gimbot, leher: [0.44, 0, 0] }], [1.5, { L: gimbot, R: gimbot, leher: [0.36, 0, 0] }]] },
  /** Bahunya turun, menghela napas. */
  lesu: { lama: 2.6, ulang: true, kunci: [[0, { dada: [0.2, 0, 0], leher: [0.34, 0, 0.05], L: [-0.02, 0, 0.02, -0.08, 0], R: [-0.02, 0, 0.02, -0.08, 0], jongkok: 0.05 }], [0.9, { dada: [0.1, 0, 0], leher: [0.24, 0, 0.05], L: [-0.02, 0, 0.05, -0.12, 0], R: [-0.02, 0, 0.05, -0.12, 0] }], [2.6, { dada: [0.2, 0, 0], leher: [0.34, 0, 0.05], L: [-0.02, 0, 0.02, -0.08, 0], R: [-0.02, 0, 0.02, -0.08, 0], jongkok: 0.05 }]] },
  /** Menguap lebar: tangan kanan menutup mulut, yang kiri meregang. */
  menguap: { lama: 2.5, kunci: [[0, NOL], [0.6, { R: [-1.3, 0, 0.2, -2.2, -0.5], L: [-1.9, 0, 0.7, -1.2, 0], dada: [-0.12, 0, 0.03], leher: [-0.2, 0, 0.05] }], [1.4, { R: [-1.35, 0, 0.2, -2.2, -0.5], L: [-2.6, 0, 0.6, -0.4, 0], dada: [-0.22, 0, 0.05], leher: [-0.34, 0, 0.08] }], [2, { R: [-0.7, 0, 0.3, -1.4, -0.2], L: [-1.2, 0, 0.7, -0.8, 0], dada: [0, 0, 0], leher: [0.05, 0, 0] }], [2.5, NOL]] },
  /** Menepuk-nepuk jok di belakangnya. */
  tepukJok: { lama: 1.8, kunci: [[0, NOL], [0.35, { L: [0.7, 0, 0.3, -0.7, 0], dada: [0, 0.3, 0] }], [0.5, { L: [0.8, 0, 0.18, -0.25, 0], dada: [0, 0.34, 0.03] }], [0.68, { L: [0.7, 0, 0.3, -0.7, 0], dada: [0, 0.32, 0] }], [0.84, { L: [0.8, 0, 0.18, -0.25, 0], dada: [0, 0.34, 0.03] }], [1.02, { L: [0.7, 0, 0.3, -0.7, 0], dada: [0, 0.32, 0] }], [1.2, { L: [0.8, 0, 0.18, -0.25, 0], dada: [0, 0.3, 0.03] }], [1.8, NOL]] },
  /** Telunjuk di bibir. */
  telunjuk: { lama: 2, kunci: [[0, NOL], [0.3, { R: [-0.96, -0.9, 0.07, -1.8, -0.03], leher: [0.06, 0, 0] }], [1.5, { R: [-0.96, -0.9, 0.07, -1.8, -0.03], leher: [0.1, 0, 0.04] }], [2, NOL]] },
  /** Dua tangan di lutut, terengah-engah. */
  terengah: { lama: 0.62, ulang: true, kunci: [[0, { dada: [0.62, 0, 0], leher: [-0.32, 0, 0], L: lutut, R: lutut, jongkok: 0.24 }], [0.31, { dada: [0.5, 0, 0], leher: [-0.26, 0, 0], L: lutut, R: lutut, jongkok: 0.2 }], [0.62, { dada: [0.62, 0, 0], leher: [-0.32, 0, 0], L: lutut, R: lutut, jongkok: 0.24 }]] },
  /** Mengulurkan barang di tangan kanan. */
  beri: { lama: 1, ulang: true, kunci: [[0, { R: [-1.15, 0, 0.06, -0.5, -0.12], dada: [0.1, 0.16, 0] }], [1, { R: [-1.15, 0, 0.06, -0.5, -0.12], dada: [0.1, 0.16, 0] }]] },
  /** Dua telapak menengadah. */
  terima: { lama: 1, ulang: true, kunci: [[0, { L: [-0.75, 0, 0.08, -0.95, -0.3], R: [-0.8, 0, 0.08, -0.9, -0.25], dada: [0.05, 0, 0], leher: [0.08, 0, 0] }], [1, { L: [-0.75, 0, 0.08, -0.95, -0.3], R: [-0.8, 0, 0.08, -0.9, -0.25], dada: [0.05, 0, 0], leher: [0.08, 0, 0] }]] },
  /** Orang dewasa menerima barang dari anak: badannya condong, tangannya rendah. */
  terimaRendah: { lama: 1, ulang: true, kunci: [[0, { L: [-0.62, 0, 0.06, -0.35, -0.3], R: [-0.66, 0, 0.06, -0.3, -0.25], dada: [0.26, 0, 0], leher: [0.1, 0, 0], jongkok: 0.1 }], [1, { L: [-0.62, 0, 0.06, -0.35, -0.3], R: [-0.66, 0, 0.06, -0.3, -0.25], dada: [0.26, 0, 0], leher: [0.1, 0, 0], jongkok: 0.1 }]] },
  /** Dua tangan memegang tali tas di depan bahu. */
  taliTas: { lama: 1, ulang: true, kunci: [[0, { L: tali, R: tali, leher: [0.06, 0, 0] }], [1, { L: tali, R: tali, leher: [0.06, 0, 0] }]] },
  /** Melihat benda kecil di depan mata. */
  amati: { lama: 1.8, ulang: true, kunci: [[0, { R: [-1.15, 0, 0.1, -1.55, -0.4], leher: [0.12, 0, 0.08] }], [0.9, { R: [-1.22, 0, 0.16, -1.5, -0.25], leher: [0.1, 0, -0.06] }], [1.8, { R: [-1.15, 0, 0.1, -1.55, -0.4], leher: [0.12, 0, 0.08] }]] },
  /** Orang dewasa merendah supaya sejajar dengan anak. */
  merendah: { lama: 1, ulang: true, kunci: [[0, { dada: [0.3, 0, 0], leher: [-0.06, 0, 0], jongkok: 0.16 }], [1, { dada: [0.3, 0, 0], leher: [-0.06, 0, 0], jongkok: 0.16 }]] },
  // ---------- hari 2 ----------
  /** Membungkuk di atas meja sambil menulis. Tangan kanannya diarahkan adegan. */
  menulis: { lama: 1, ulang: true, kunci: [[0, { dada: [0.24, 0, 0], leher: [0.3, 0, 0], L: [-0.62, 0, 0.12, -0.95, -0.55] }], [1, { dada: [0.24, 0, 0], leher: [0.3, 0, 0], L: [-0.62, 0, 0.12, -0.95, -0.55] }]] },
  /** Menjulurkan kepala untuk mengintip. */
  intip: { lama: 1, ulang: true, kunci: [[0, { dada: [0.3, 0, 0.08], leher: [-0.12, 0, 0.12], L: [0.25, 0, 0.12, -0.3, 0], R: [0.25, 0, 0.12, -0.3, 0], naik: 0.02 }], [1, { dada: [0.3, 0, 0.08], leher: [-0.12, 0, 0.12], L: [0.25, 0, 0.12, -0.3, 0], R: [0.25, 0, 0.12, -0.3, 0], naik: 0.02 }]] },
  /** Menghitung lembar uang di tangan kiri dengan jempol kanan. */
  hitungUang: { lama: 0.9, ulang: true, kunci: [[0, { L: [-0.6, 0, 0.05, -1.35, -0.6], R: [-0.62, 0, 0.05, -1.4, -0.7], leher: [0.32, 0, 0] }], [0.45, { L: [-0.6, 0, 0.05, -1.35, -0.6], R: [-0.7, 0, 0.12, -1.25, -0.5], leher: [0.32, 0, 0.03] }], [0.9, { L: [-0.6, 0, 0.05, -1.35, -0.6], R: [-0.62, 0, 0.05, -1.4, -0.7], leher: [0.32, 0, 0] }]] },
  /** Berdiri di pintu angkot: tangan kiri berpegangan, yang kanan melambai ke jalan. */
  kernet: { lama: 1.3, ulang: true, kunci: [[0, { L: [-2.35, 0, 0.35, -0.55, 0], R: [-0.9, 0, 0.75, -0.3, 0], dada: [0.08, 0, -0.1] }], [0.65, { L: [-2.35, 0, 0.35, -0.55, 0], R: [-1.35, 0, 0.6, -0.75, 0], dada: [0.12, 0, -0.12] }], [1.3, { L: [-2.35, 0, 0.35, -0.55, 0], R: [-0.9, 0, 0.75, -0.3, 0], dada: [0.08, 0, -0.1] }]] },
  // ---------- hari 3 dan 4 ----------
  /** Ikannya diangkat tinggi, badannya ikut meloncat. */
  angkatIkan: { lama: 3, ulang: true, kunci: [[0, { R: [-1.5, 0, 0.35, -0.9, -0.2], L: [-0.6, 0, 0.4, -1.2, 0] }], [0.2, { R: [-1.9, 0, 0.3, -0.7, -0.25], L: [-1, 0, 0.6, -1, 0], naik: 0.07, dada: [-0.1, 0, 0] }], [0.42, { R: [-1.7, 0, 0.35, -0.85, -0.25], L: [-0.8, 0, 0.5, -1.1, 0], jongkok: 0.08 }], [0.62, { R: [-1.9, 0, 0.3, -0.7, -0.25], L: [-1, 0, 0.6, -1, 0], naik: 0.06, dada: [-0.1, 0, 0] }], [0.9, { R: [-1.6, 0, 0.35, -0.85, -0.25], L: [-0.6, 0, 0.35, -1.2, 0] }], [3, { R: [-1.5, 0, 0.35, -0.9, -0.2], L: [-0.6, 0, 0.35, -1.2, 0] }]] },
  /** Plastik berisi ikan diangkat ke depan muka dengan tangan kiri. */
  pamerKantong: { lama: 2, ulang: true, kunci: [[0, { L: [-1.35, 0, 0.1, -0.95, -0.25], leher: [0.08, 0, 0] }], [1, { L: [-1.42, 0, 0.12, -0.9, -0.2], leher: [0.06, 0, 0.06] }], [2, { L: [-1.35, 0, 0.1, -0.95, -0.25], leher: [0.08, 0, 0] }]] },
  dudukTanah: { lama: 1, ulang: true, kunci: [[0, { duduk: 1, dada: [0.16, 0, 0], L: lutut, R: lutut }], [1, { duduk: 1, dada: [0.16, 0, 0], L: lutut, R: lutut }]] },
  dudukTunduk: { lama: 1, ulang: true, kunci: [[0, { duduk: 1, dada: [0.3, 0, 0], leher: [0.24, 0, 0], L: lutut, R: lutut }], [1, { duduk: 1, dada: [0.3, 0, 0], leher: [0.24, 0, 0], L: lutut, R: lutut }]] },
  /** Sambil duduk, menyenggol bahu teman di sebelah kanannya. */
  senggol: { lama: 9, ulang: true, kunci: [[0, { duduk: 1, dada: [0.14, 0, -0.08], L: lutut, R: lutut }], [0.25, { duduk: 1, dada: [0.12, 0, -0.1], L: lutut, R: lutut }], [0.45, { duduk: 1, dada: [0.14, 0, 0.42], L: lutut, R: lutut }], [0.95, { duduk: 1, dada: [0.16, 0, 0], L: lutut, R: lutut }], [9, { duduk: 1, dada: [0.16, 0, 0], L: lutut, R: lutut }]] },
  tersenggol: { lama: 9, ulang: true, kunci: [[0, { duduk: 1, dada: [0.2, 0, 0.3], leher: [0.1, 0, -0.1], L: lutut, R: lutut }], [0.4, { duduk: 1, dada: [0.16, 0, 0.1], L: lutut, R: lutut }], [0.9, { duduk: 1, dada: [0.12, 0, 0], L: lutut, R: lutut }], [9, { duduk: 1, dada: [0.12, 0, 0], L: lutut, R: lutut }]] },
  // ---------- hari 5 dan 6: gudang, kejaran, dan balai ----------
  /** Dua tangan menekan pompa tangan sampai ke bawah, lalu menariknya lagi. */
  memompa: { lama: 0.9, ulang: true, kunci: [[0, { dada: [0.28, 0, 0], leher: [0.1, 0, 0], L: [-0.95, 0, 0.02, -0.95, -0.35], R: [-0.95, 0, 0.02, -0.95, -0.35] }], [0.38, { dada: [0.62, 0, 0], leher: [-0.05, 0, 0], jongkok: 0.16, L: [-0.75, 0, 0.02, -0.25, -0.3], R: [-0.75, 0, 0.02, -0.25, -0.3] }], [0.9, { dada: [0.28, 0, 0], leher: [0.1, 0, 0], L: [-0.95, 0, 0.02, -0.95, -0.35], R: [-0.95, 0, 0.02, -0.95, -0.35] }]] },
  /** Jongkok di samping sepeda, tangan kanan memutar pedalnya. */
  putarPedal: { lama: 1, ulang: true, kunci: [[0, { jongkok: 1, dada: [0.35, 0, 0], L: [-0.95, 0, 0.2, -0.4, -0.1], R: [-0.75, 0, 0.1, -0.5, -0.1] }], [0.25, { jongkok: 1, dada: [0.38, 0.05, 0], L: [-0.95, 0, 0.2, -0.4, -0.1], R: [-1.05, 0, 0.1, -0.35, -0.1] }], [0.5, { jongkok: 1, dada: [0.35, 0, 0], L: [-0.95, 0, 0.2, -0.4, -0.1], R: [-1.15, 0, 0.1, -0.8, -0.1] }], [0.75, { jongkok: 1, dada: [0.32, -0.05, 0], L: [-0.95, 0, 0.2, -0.4, -0.1], R: [-0.85, 0, 0.1, -0.95, -0.1] }], [1, { jongkok: 1, dada: [0.35, 0, 0], L: [-0.95, 0, 0.2, -0.4, -0.1], R: [-0.75, 0, 0.1, -0.5, -0.1] }]] },
  /** Dua tangan di setang yang ada di sisi kirinya, sambil berjalan. */
  menuntun: { lama: 1, ulang: true, kunci: [[0, { dada: [0.14, 0.18, 0], L: [-0.7, 0, 0.45, -0.45, 0], R: [-0.85, 0, -0.1, -0.7, -0.6] }], [1, { dada: [0.14, 0.18, 0], L: [-0.7, 0, 0.45, -0.45, 0], R: [-0.85, 0, -0.1, -0.7, -0.6] }]] },
  /** Duduk pura-pura tidur, kepalanya jatuh pelan lalu tersentak. */
  tidurDuduk: { lama: 3.4, ulang: true, kunci: [[0, { duduk: 1, dada: [0.12, 0, 0.06], leher: [0.2, 0, 0.16], L: lutut, R: lutut }], [2.6, { duduk: 1, dada: [0.2, 0, 0.1], leher: [0.5, 0, 0.26], L: lutut, R: lutut }], [2.85, { duduk: 1, dada: [0.1, 0, 0.04], leher: [0.12, 0, 0.1], L: lutut, R: lutut }], [3.4, { duduk: 1, dada: [0.12, 0, 0.06], leher: [0.2, 0, 0.16], L: lutut, R: lutut }]] },
  /** Berdiri di atas bangku sambil mengangkat buku tinggi-tinggi. */
  /** Mengacungkan benda di tangan kanannya tinggi-tinggi, di samping kepala. */
  angkatBuku: { lama: 1.3, ulang: true, kunci: [[0, { R: [-2.7, 0, 0.5, -0.12, 0], dada: [-0.06, 0, 0], leher: [-0.04, 0, 0] }], [0.65, { R: [-2.6, 0, 0.64, -0.2, 0], dada: [-0.04, 0.06, 0], leher: [-0.02, 0.06, 0] }], [1.3, { R: [-2.7, 0, 0.5, -0.12, 0], dada: [-0.06, 0, 0], leher: [-0.04, 0, 0] }]] },
  naikBangku: { lama: 1.3, ulang: true, kunci: [[0, { naik: 0.46, R: [-2.7, 0, 0.5, -0.12, 0], L: [-0.6, 0, 0.55, -1.1, 0.2], dada: [-0.08, 0, 0], leher: [-0.04, 0, 0] }], [0.65, { naik: 0.46, R: [-2.6, 0, 0.64, -0.2, 0], L: [-0.75, 0, 0.7, -0.9, 0.3], dada: [-0.05, 0.08, 0], leher: [-0.02, 0.1, 0] }], [1.3, { naik: 0.46, R: [-2.7, 0, 0.5, -0.12, 0], L: [-0.6, 0, 0.55, -1.1, 0.2], dada: [-0.08, 0, 0], leher: [-0.04, 0, 0] }]] },
  // ---------- hari 7 ----------
  /** Mengetuk pintu tiga kali: kena di detik 0,42, 0,7, dan 0,98. */
  ketuk: { lama: 1.5, kunci: [[0, NOL], [0.3, { R: [-1.35, 0, 0.1, -1.15, -0.1], dada: [0.03, 0.1, 0] }], [0.42, { R: [-1.45, 0, 0.1, -0.85, -0.1], dada: [0.06, 0.14, 0] }], [0.56, { R: [-1.35, 0, 0.1, -1.15, -0.1], dada: [0.03, 0.1, 0] }], [0.7, { R: [-1.45, 0, 0.1, -0.85, -0.1], dada: [0.06, 0.14, 0] }], [0.84, { R: [-1.35, 0, 0.1, -1.15, -0.1], dada: [0.03, 0.1, 0] }], [0.98, { R: [-1.45, 0, 0.1, -0.85, -0.1], dada: [0.06, 0.14, 0] }], [1.15, { R: [-1.1, 0, 0.1, -1.1, -0.1] }], [1.5, NOL]] },
  /** Mengeringkan tangan di kain bajunya. */
  lapTangan: { lama: 0.8, ulang: true, kunci: [[0, { L: [-0.35, 0, 0.02, -0.8, -0.75], R: [-0.4, 0, 0.02, -0.95, -0.8], dada: [0.1, 0, 0], leher: [0.16, 0, 0] }], [0.4, { L: [-0.42, 0, 0.02, -0.98, -0.8], R: [-0.33, 0, 0.02, -0.78, -0.75], dada: [0.1, 0.03, 0], leher: [0.16, 0, 0.03] }], [0.8, { L: [-0.35, 0, 0.02, -0.8, -0.75], R: [-0.4, 0, 0.02, -0.95, -0.8], dada: [0.1, 0, 0], leher: [0.16, 0, 0] }]] },
  /** Punggung tangan kanan di depan mulut, kepalanya menunduk sedikit. */
  tutupMulut: { lama: 1, ulang: true, kunci: [[0, { R: [-1.2, -0.9, 0.43, -1.56, -0.33], L: [-0.35, 0, 0.02, -1.2, -0.85], dada: [0.08, 0, 0], leher: [0.14, 0, 0.04] }], [1, { R: [-1.2, -0.9, 0.43, -1.56, -0.33], L: [-0.35, 0, 0.02, -1.2, -0.85], dada: [0.08, 0, 0], leher: [0.14, 0, 0.04] }]] },
  /** Berat di tangan kiri: badannya miring ke kanan. */
  jinjing: { lama: 1, ulang: true, kunci: [[0, { L: [-0.02, 0, 0.06, -0.06, 0], R: [-0.1, 0, 0.5, -0.35, 0], dada: [0.05, 0, 0.16], leher: [0, 0, -0.1] }], [1, { L: [-0.02, 0, 0.06, -0.06, 0], R: [-0.1, 0, 0.5, -0.35, 0], dada: [0.05, 0, 0.16], leher: [0, 0, -0.1] }]] },
  /** Berbaring telentang, tangan di samping badan. */
  tidurDatar: { lama: 2.8, ulang: true, kunci: [[0, { L: [-0.05, 0, 0.16, -0.12, 0], R: [-0.05, 0, 0.16, -0.12, 0] }], [1.4, { L: [-0.09, 0, 0.16, -0.12, 0], R: [-0.09, 0, 0.16, -0.12, 0], dada: [-0.05, 0, 0] }], [2.8, { L: [-0.05, 0, 0.16, -0.12, 0], R: [-0.05, 0, 0.16, -0.12, 0] }]] },
  /** Berjinjit mengendap, badan sedikit membungkuk. */
  jinjit: { lama: 1.1, ulang: true, kunci: [[0, { naik: 0.05, dada: [0.24, 0, 0], leher: [-0.1, 0, 0], L: [-0.6, 0, 0.3, -1.3, -0.2], R: [-0.6, 0, 0.3, -1.3, -0.2] }], [0.55, { naik: 0.075, dada: [0.28, 0, 0.03], leher: [-0.1, 0.25, 0], L: [-0.7, 0, 0.3, -1.35, -0.2], R: [-0.55, 0, 0.3, -1.25, -0.2] }], [1.1, { naik: 0.05, dada: [0.24, 0, 0], leher: [-0.1, 0, 0], L: [-0.6, 0, 0.3, -1.3, -0.2], R: [-0.6, 0, 0.3, -1.3, -0.2] }]] },
  /** Mendorong pintu yang seret dengan dua tangan, sampai terbuka. */
  dorongPintu: { lama: 1.8, kunci: [[0, NOL], [0.35, { dada: [0.35, 0, 0], jongkok: 0.12, L: [-1.3, 0, 0.12, -0.7, 0], R: [-1.3, 0, 0.12, -0.7, 0] }], [0.8, { dada: [0.42, 0, 0], jongkok: 0.18, leher: [-0.15, 0, 0], L: [-1.35, 0, 0.12, -0.55, 0], R: [-1.35, 0, 0.12, -0.55, 0] }], [1.3, { dada: [0.5, 0, 0], jongkok: 0.1, L: [-1.45, 0, 0.12, -0.1, 0], R: [-1.45, 0, 0.12, -0.1, 0] }], [1.8, NOL]] },
  /** Menarik kain penutup ke arah badan dalam satu sentakan. */
  tarikKain: { lama: 1.3, kunci: [[0, NOL], [0.35, { dada: [0.38, 0, 0], L: [-1.2, 0, 0.1, -0.15, 0], R: [-1.2, 0, 0.1, -0.15, 0] }], [0.6, { dada: [-0.14, 0.2, 0], leher: [0.08, 0, 0], L: [-0.4, 0, 0.3, -1.5, 0], R: [-0.4, 0, 0.4, -1.5, 0] }], [0.95, { dada: [-0.08, 0.15, 0], L: [-0.4, 0, 0.3, -1.4, 0], R: [-0.4, 0, 0.4, -1.4, 0] }], [1.3, NOL]] },
  /** Menahan bersin, lalu bersin. */
  bersin: { lama: 1.5, kunci: [[0, NOL], [0.6, { dada: [-0.16, 0, 0], leher: [-0.28, 0, 0], R: [-1.05, -0.8, 0.05, -1.65, -0.1] }], [0.78, { dada: [0.48, 0, 0], leher: [0.32, 0, 0], jongkok: 0.1, R: [-1.2, -0.9, 0.43, -1.56, -0.33] }], [1.1, { dada: [0.24, 0, 0], leher: [0.14, 0, 0], R: [-1.2, -0.9, 0.43, -1.56, -0.33] }], [1.5, NOL]] },
  /** Mengulurkan tangan kanan dan mengguncangnya pelan. */
  salaman: { lama: 0.7, ulang: true, kunci: [[0, { R: [-0.95, 0, 0.02, -0.5, -0.15], dada: [0.12, 0.1, 0] }], [0.35, { R: [-1.08, 0, 0.02, -0.5, -0.15], dada: [0.14, 0.1, 0], leher: [0.06, 0, 0] }], [0.7, { R: [-0.95, 0, 0.02, -0.5, -0.15], dada: [0.12, 0.1, 0] }]] },
  /** Orang dewasa berjabat tangan dengan anak: badannya merendah. */
  salamanRendah: { lama: 1, ulang: true, kunci: [[0, { R: [-0.75, 0, 0.02, -0.25, -0.15], dada: [0.36, 0.12, 0], leher: [-0.1, 0, 0], jongkok: 0.2 }], [1, { R: [-0.75, 0, 0.02, -0.25, -0.15], dada: [0.36, 0.12, 0], leher: [-0.1, 0, 0], jongkok: 0.2 }]] },
  /** Silau: lengan kanan menutupi mata. */
  silau: { lama: 1, ulang: true, kunci: [[0, { R: [-2.01, 0.04, -0.55, -0.78, -0.1], leher: [0.1, 0.25, 0.08], dada: [-0.08, 0.15, 0] }], [1, { R: [-2.01, 0.04, -0.55, -0.78, -0.1], leher: [0.1, 0.25, 0.08], dada: [-0.08, 0.15, 0] }]] },
  /** Mengipas muka dengan telapak tangan, di siang yang terik. */
  kipasTangan: { lama: 0.7, ulang: true, kunci: [[0, { R: [-1.12, 0, 0.32, -2.0, -0.12], dada: [-0.04, 0, 0], leher: [-0.09, 0, 0.04] }], [0.35, { R: [-1.08, 0, 0.32, -2.0, -0.58], dada: [-0.04, 0, 0], leher: [-0.09, 0, 0.04] }], [0.7, { R: [-1.12, 0, 0.32, -2.0, -0.12], dada: [-0.04, 0, 0], leher: [-0.09, 0, 0.04] }]] },
} satisfies Record<string, Klip>;
export type NamaKlip = keyof typeof KLIP;

function isi(s: Sikap, a: Float32Array) {
  a.fill(0); a.set(s.pinggul ?? [0, 0, 0], N.pinggul); a.set(s.dada ?? [0, 0, 0], N.dada); a.set(s.leher ?? [0, 0, 0], N.leher);
  if (s.L) { a.set(s.L, N.L); a[N.bL] = 1; } if (s.R) { a.set(s.R, N.R); a[N.bR] = 1; }
  a[N.jongkok] = s.jongkok ?? 0; a[N.naik] = s.naik ?? 0; a[N.duduk] = s.duduk ?? 0; a.set(s.kakiL ?? [0, 0], N.kakiL); a.set(s.kakiR ?? [0, 0], N.kakiR); return a;
}
const A = new Float32Array(PANJANG), B = new Float32Array(PANJANG);
/** Nilai klip pada detik `t`, ditulis ke `ke`. Lengan yang tidak disebut mengikuti pose biasa. */
export function ambil(k: Klip, t: number, ke: Float32Array) {
  if (k.ulang) t %= k.lama; let i = 0; while (i < k.kunci.length - 2 && t > k.kunci[i + 1][0]) i++;
  const [t0, s0] = k.kunci[i], [t1, s1] = k.kunci[Math.min(i + 1, k.kunci.length - 1)], u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1))), w = u * u * (3 - 2 * u); isi(s0, A); isi(s1, B);
  for (const [n, b] of [[N.L, N.bL], [N.R, N.bR]]) for (let q = 0; q < 5; q++) { if (!A[b]) A[n + q] = B[n + q]; if (!B[b]) B[n + q] = A[n + q]; } // hanya bobotnya yang berubah
  for (let q = 0; q < PANJANG; q++) ke[q] = A[q] + (B[q] - A[q]) * w;
}

/** Isi larik lakon yang bergerak dengan pegas, jadi perpindahan antargerakan selalu mulus dan sedikit terayun. */
export class Pegas {
  readonly v = new Float32Array(PANJANG); private laju = new Float32Array(PANJANG);
  langsung(ke: Float32Array) { this.v.set(ke); this.laju.fill(0); }
  update(dt: number, ke: Float32Array) {
    for (const [n, b] of [[N.L, N.bL], [N.R, N.bR]]) if (this.v[b] < 0.02 && ke[b] > 0) for (let q = 0; q < 5; q++) { this.v[n + q] = ke[n + q]; this.laju[n + q] = 0; }
    const langkah = Math.ceil(dt / 0.012), h = dt / langkah;
    for (let i = 0; i < PANJANG; i++) {
      const lengan = i >= N.L && i <= N.bR, bobot = i === N.bL || i === N.bR, f = bobot ? 13 : lengan ? 17 : i === N.jongkok || i === N.duduk ? 9 : i >= N.naik ? 20 : i >= N.leher && i < N.L ? 13 : 11, redam = bobot || i === N.jongkok || i === N.duduk ? 1 : 0.8;
      if (lengan && !bobot && !ke[i < N.bL ? N.bL : N.bR]) continue; // lengan yang dilepas memudar di tempatnya
      for (let k = 0; k < langkah; k++) { this.laju[i] += ((ke[i] - this.v[i]) * f * f - 2 * redam * f * this.laju[i]) * h; this.v[i] += this.laju[i] * h; }
    }
  }
}
