import { useEffect, useState } from 'react';
import type { BoardItem } from '../lib/types';
import { loadImage } from '../lib/images';
import { cx } from '../lib/utils';

export function useImage(id?: string) {
  const [url, setUrl] = useState<string | undefined>();
  useEffect(() => {
    let alive = true;
    if (!id) return setUrl(undefined);
    loadImage(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}

export const sizeClass = (s: BoardItem['size']) =>
  s === 'tall' ? 'col-span-1 row-span-3' : s === 'wide' ? 'col-span-2 row-span-2' : 'col-span-1 row-span-2';

export const toneClass = (t: BoardItem['tone']) =>
  t === 'cocoa' ? 'bg-brand text-white' : t === 'sand' ? 'bg-sun-soft text-cocoa' : 'bg-white text-cocoa border border-sand';

/** Visual content of a tile, shared by the editable board and the summary. */
export function TileContent({ item, compact }: { item: BoardItem; compact?: boolean }) {
  const url = useImage(item.imageId);
  if (item.kind === 'image') {
    return url ? (
      <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />
    ) : (
      <div className="h-full w-full animate-pulse bg-sand-soft" />
    );
  }
  if (item.kind === 'word') {
    return (
      <div className={cx('flex h-full w-full items-center justify-center p-4 text-center', toneClass(item.tone))}>
        <span className={cx('font-display font-semibold leading-tight', compact ? 'text-2xl' : 'text-[clamp(1.6rem,3.6vw,2.6rem)]')}>{item.text}</span>
      </div>
    );
  }
  return (
    <div className={cx('flex h-full w-full flex-col justify-center p-5 md:p-6', toneClass(item.tone))}>
      <span className="font-display text-4xl font-semibold leading-none opacity-40" aria-hidden>
        ”
      </span>
      <p className={cx('mt-1 font-display font-medium leading-[1.7]', compact ? 'text-[13px]' : 'text-[15px] md:text-[17px]')}>{item.text}</p>
    </div>
  );
}
