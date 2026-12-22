import { isNative, shareFileNative } from './native';

type Downloads = { save: (r: { filename: string; data: Blob }) => Promise<unknown> };
type ClaudeHost = { use: (name: string) => Promise<unknown> };

/** True when the page runs inside another frame (e.g. a hosted preview), where print may be blocked. */
export const canPrint = (() => {
  if (isNative) return false;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
})();

export const isFramed = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

/**
 * Saves a generated file. Inside a Claude artifact, direct downloads are blocked,
 * so it uses the host's `downloads` capability; everywhere else, a normal link download.
 */
export async function saveFile(filename: string, blob: Blob) {
  if (isNative) {
    await shareFileNative(filename, blob);
    return;
  }
  const host = (window as unknown as { claude?: ClaudeHost }).claude;
  if (host?.use) {
    const downloads = (await host.use('downloads')) as Downloads | null;
    if (downloads) {
      await downloads.save({ filename, data: blob });
      return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
