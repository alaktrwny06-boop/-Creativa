import { Capacitor } from '@capacitor/core';

/** True inside the iOS app (Capacitor); false in the browser. */
export const isNative = Capacitor.isNativePlatform();

type Feel = 'light' | 'success' | 'warning';
/** Haptic feedback on iPhone; a short vibration where the browser supports it. */
export async function haptic(feel: Feel = 'light') {
  try {
    if (isNative) {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (feel === 'light') await Haptics.impact({ style: ImpactStyle.Light });
      else await Haptics.notification({ type: feel === 'success' ? NotificationType.Success : NotificationType.Warning });
    } else {
      navigator.vibrate?.(feel === 'light' ? 8 : [12, 40, 12]);
    }
  } catch {
    /* haptics are a nicety */
  }
}

/** Status bar and native splash: called once after the first render. */
export async function initNative() {
  if (!isNative) return;
  document.documentElement.classList.add('native');
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  StatusBar.setStyle({ style: Style.Light }).catch(() => {});
  SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** In the iOS app, files are written to the cache and handed to the share sheet (Save to Files, AirDrop, WhatsApp…). */
export async function shareFileNative(filename: string, blob: Blob) {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: filename, data: await toBase64(blob), directory: Directory.Cache });
  await Share.share({ title: filename, files: [uri] });
}
