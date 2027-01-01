// Layar memuat. Gambarnya sendiri dijalankan langsung dari index.html supaya tampil sebelum game selesai diunduh; di sini garis kemajuan dan cara menutupnya.
const akar = document.getElementById('loading') as (HTMLElement & { henti?: () => void }) | null, garis = akar?.querySelector('i');
let penuh = 0, usai: () => void; const PUDAR = 0.9, MENU = 0.5;
/** Selesai saat layarnya mulai ditutup. Unduhan yang tidak dibutuhkan menu menunggu ini. */
export const dimuat = new Promise<void>((ya) => (usai = () => { layarMuat.tampil = false; ya(); })), layarMuat = { tampil: !!akar };
// tombol menu sudah terpasang di balik layar ini, jadi Enter dan Spasi tidak boleh menekannya
const tahan = (e: KeyboardEvent) => { if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') e.preventDefault(); };
addEventListener('keydown', tahan, true); addEventListener('keyup', tahan, true);

/** Majukan garisnya ke `t` (0-1). `detik` panjang dipakai sebelum kerja berat: garisnya digerakkan kartu grafis, jadi tetap jalan saat halaman berhenti. */
export function maju(t: number, detik = 0.3) { if (t <= penuh || !garis) return; penuh = t; garis.style.transition = `transform ${detik}s ${detik > 1 ? 'ease-out' : 'linear'}`; garis.style.transform = `scaleX(${t})`; }
/** Tunggu sampai yang barusan diubah benar-benar tergambar. Di tab tersembunyi tidak ada gambar, jadi tidak ditunggu lama. */
export const tergambar = () => new Promise<void>((ya) => { setTimeout(ya, 120); requestAnimationFrame(() => requestAnimationFrame(() => ya())); });
export function gagalMemuat(teks: string) { if (akar) { akar.querySelector('p')!.textContent = teks; akar.classList.add('gagal'); } }
/** Buang layarnya sekarang juga. */
export function buang() { akar?.henti?.(); akar?.remove(); removeEventListener('keydown', tahan, true); removeEventListener('keyup', tahan, true); usai(); }
let ditutup = false;
/** Pudarkan gambar terakhir ke kampung yang sudah hidup. Judulnya bergeser tepat ke judul menu, lalu menunya muncul di bawahnya. */
export function pamit() {
  if (ditutup) return; ditutup = true; maju(1); akar?.henti?.(); usai();
  const menu = document.getElementById('menu'), judul = akar?.querySelector('h2'), ke = menu?.querySelector('h1'), a = judul?.getBoundingClientRect(), b = ke?.getBoundingClientRect(); akar?.classList.add('pamit');
  if (a && b?.width) { const k = parseFloat(getComputedStyle(ke!).fontSize) / parseFloat(getComputedStyle(judul!).fontSize); judul!.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${k})` }], { duration: PUDAR * 1000, easing: 'ease-in-out', fill: 'forwards' }); } else judul?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: PUDAR * 1000, fill: 'forwards' });
  menu?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MENU * 1000, delay: PUDAR * 750, fill: 'backwards', easing: 'ease-out' });
  setTimeout(buang, (PUDAR * 0.75 + MENU) * 1000 + 60);
}
