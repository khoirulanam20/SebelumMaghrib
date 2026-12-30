import { layar } from '../core/setelan';

/** Safari di iPhone tidak mengizinkan halaman web layar penuh. Satu-satunya jalan: dibuka dari ikon di layar utama. */
export const perluDipasang = () => /iPhone|iPod/.test(navigator.userAgent) && !(navigator as Navigator & { standalone?: boolean }).standalone && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

/** Layar penuh dan terkunci mendatar di HP yang mendukungnya. Harus dipanggil dari ketukan. */
export function layarPenuh() {
  const e = document.documentElement; if (!layar.sentuh || document.fullscreenElement || !e.requestFullscreen) return;
  e.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {});
}
