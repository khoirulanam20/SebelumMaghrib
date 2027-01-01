// Jingle layar memuat dan menu awal. Ada tiga, bergiliran tiap kali game dibuka. Berkasnya dari tools/jingle.mjs.
import ULANG from './jingle.json';
import { dimuat } from './memuat';
import { ikuti, setelan } from './setelan';

const NAMA = Object.keys(ULANG) as (keyof typeof ULANG)[], KUNCI = 'bocil.jingle', DI_MENU = 0.7;
let ctx: AudioContext | null = null, keras: GainNode, sumber: AudioBufferSourceNode | null = null, isi: Promise<AudioBuffer> | null = null, diMenu = false, usai = false, dicoba = false;
const ajakan = document.getElementById('ajak-musik'), volume = () => setelan.volume * setelan.musik * (diMenu ? DI_MENU : 1);

/** Giliran sesudah yang terakhir terdengar. Pertama kali: acak. */
function giliran() { let i = -1; try { i = NAMA.indexOf(localStorage.getItem(KUNCI) as typeof NAMA[number]); } catch { /* penyimpanan diblokir: acak */ } return NAMA[i < 0 ? Math.floor(Math.random() * NAMA.length) : (i + 1) % NAMA.length]; }
const nama = giliran();
/** Yang sudah ditunggu pemain didahulukan dari model. */
const ambil = (priority: RequestPriority = 'high') => (isi ??= fetch(`${import.meta.env.BASE_URL}jingle/${nama}.mp3`, { priority }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => ctx!.decodeAudioData(b)));
const boleh = () => !usai && !sumber && ctx?.state === 'running' && volume() > 0 && !document.hidden;

async function bunyikan() {
  if (!boleh()) return; let b: AudioBuffer; try { b = await ambil(); } catch (err) { console.warn('Jingle gagal dimuat', err); usai = true; ajak(); return; }
  if (!boleh()) return;
  const q = (sumber = ctx!.createBufferSource()), [s, l] = ULANG[nama]; q.buffer = b; q.loop = true; q.loopStart = s; q.loopEnd = s + l; q.connect(keras);
  // di menu, ketukan pertama bisa saja tombol "Lanjutkan": diberi jeda sebentar supaya jinglenya tidak sempat berbunyi sepotong
  const t = ctx!.currentTime + (diMenu ? 0.35 : 0); keras.gain.setValueAtTime(0, t); keras.gain.linearRampToValueAtTime(volume(), t + 0.3); q.start(t); ajak();
  try { localStorage.setItem(KUNCI, nama); } catch { /* lain kali acak lagi */ }
}
/** Ajakan mengetuk hanya ada selama musiknya tertahan browser. */
function ajak() { if (ajakan) ajakan.hidden = !dicoba || usai || !!sumber || volume() <= 0 || ctx?.state === 'running'; }
function bangun() { if (usai || !ctx || ctx.state === 'running' || ctx.state === 'closed' || volume() <= 0) return; ctx.resume().catch(() => {}); }
const PICU = ['pointerdown', 'touchend', 'keydown'] as const;
const sembunyi = () => { if (!ctx || usai) return; if (document.hidden) void ctx.suspend(); else if (sumber) bangun(); };

/** Siapkan jingle. Dipanggil sekali, sebelum model diunduh. */
export function siapkanJingle() {
  try { ctx = new AudioContext(); } catch { usai = true; return; }
  keras = ctx.createGain(); keras.gain.value = 0; keras.connect(ctx.destination); ctx.onstatechange = () => { ajak(); void bunyikan(); };
  for (const p of PICU) addEventListener(p, bangun, true); addEventListener('visibilitychange', sembunyi);
  ikuti(() => { if (usai || !ctx) return; if (sumber) keras.gain.setTargetAtTime(volume(), ctx.currentTime, 0.05); else void bunyikan(); ajak(); });
  void bunyikan(); setTimeout(() => { dicoba = true; ajak(); if (!usai && volume() > 0) ambil('low').catch(() => {}); }, 1200); // browser yang mengizinkan butuh sebentar untuk menyala. Yang menahannya: berkasnya diambil dulu supaya ketukannya langsung berbunyi
  void dimuat.then(() => { diMenu = true; if (usai) return; if (sumber) keras.gain.setTargetAtTime(volume(), ctx!.currentTime + 0.3, 0.6); else if (volume() > 0) ambil('low').catch(() => {}); });
}
/** Permainan dimulai: musiknya memudar, lalu suara kampung yang terdengar. */
export function tutupJingle() {
  if (usai) return; usai = true; for (const p of PICU) removeEventListener(p, bangun, true); removeEventListener('visibilitychange', sembunyi); if (!ctx) return; const c = ctx, t = c.currentTime, v = keras.gain.value; c.onstatechange = null;
  keras.gain.cancelScheduledValues(t); keras.gain.setValueAtTime(v, t); keras.gain.linearRampToValueAtTime(0, t + 1.5); setTimeout(() => void c.close().catch(() => {}), 1700);
}
