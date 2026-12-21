import { clear } from 'idb-keyval';
import type { PlannerData } from './types';
import { loadImage } from './images';
import { set } from 'idb-keyval';

const PREFIX = 'planner2027:img:';

export async function exportBackup(data: PlannerData) {
  const images: Record<string, string> = {};
  for (const b of data.board) {
    if (b.imageId) {
      const v = await loadImage(b.imageId);
      if (v) images[b.imageId] = v;
    }
  }
  const blob = new Blob([JSON.stringify({ app: 'planner-2027', version: 1, data, images })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'my-2027-plan-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function readBackup(file: File): Promise<PlannerData> {
  const json = JSON.parse(await file.text());
  if (json?.app !== 'planner-2027' || !json.data) throw new Error('invalid');
  for (const [id, url] of Object.entries(json.images ?? {})) await set(PREFIX + id, url);
  return json.data as PlannerData;
}

export const clearImages = () => clear();
