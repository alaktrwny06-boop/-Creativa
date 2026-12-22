import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ImagePlus, Maximize2, Paintbrush, Pencil, Quote, RefreshCw, Trash2, Type } from 'lucide-react';
import { useRef, useState } from 'react';
import type { BoardItem, BoardKind, BoardSize, BoardTone } from '../lib/types';
import { deleteImage, saveImage } from '../lib/images';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { Sheet, useToast } from '../components/Overlay';
import { AutoTextarea, Button, EmptyState, Field, Segmented, TextInput } from '../components/ui';
import { TileContent, sizeClass } from '../components/BoardTile';
import { cx } from '../lib/utils';

const SIZES: BoardSize[] = ['square', 'tall', 'wide'];
const TONES: BoardTone[] = ['paper', 'sand', 'cocoa'];
const STARTER_WORDS = ['طمأنينة', 'نمو', 'شجاعة', 'امتنان', 'توازن', 'حرية'];

export function Board() {
  const board = usePlanner((s) => s.board);
  const add = usePlanner((s) => s.addBoardItem);
  const reorder = usePlanner((s) => s.reorderBoard);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [composer, setComposer] = useState<{ kind: Exclude<BoardKind, 'image'>; item?: BoardItem } | null>(null);
  const toast = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    let failed = 0;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith('image/')) {
        failed++;
        continue;
      }
      try {
        const imageId = await saveImage(f);
        add({ kind: 'image', imageId, size: board.length % 3 === 1 ? 'tall' : 'square', tone: 'paper' });
      } catch {
        failed++;
      }
    }
    setBusy(false);
    if (failed) toast({ message: `تعذّر إضافة ${failed === 1 ? 'ملف واحد' : failed + ' ملفات'}. اختر صورًا بصيغة JPG أو PNG.` });
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = board.map((b) => b.id);
    reorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };

  return (
    <div className="page">
      <StepHeader step="board" />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Button onClick={() => fileRef.current?.click()} disabled={busy}>
          <ImagePlus size={17} />
          {busy ? 'جارٍ رفع الصور…' : 'إضافة صور'}
        </Button>
        <Button variant="secondary" onClick={() => setComposer({ kind: 'quote' })}>
          <Quote size={16} />
          عبارة تحفيزية
        </Button>
        <Button variant="secondary" onClick={() => setComposer({ kind: 'word' })}>
          <Type size={16} />
          كلمة
        </Button>
        {board.length > 1 && <p className="ms-auto hidden text-[13px] text-ink-faint md:block">اسحب أي عنصر لتغيير مكانه</p>}
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
      </div>

      {board.length === 0 ? (
        <EmptyState
          art={<MoodboardArt />}
          title="لوحتك ما زالت بيضاء"
          body="أضف صور أماكن تحلم بزيارتها، أو بيت تتمناه، أو شخصية تلهمك. وأضف كلمات تختصر ما تريد أن تشعر به."
          action={
            <div className="flex flex-col items-center gap-4">
              <Button onClick={() => fileRef.current?.click()}>
                <ImagePlus size={17} />
                إضافة أول صورة
              </Button>
              <div className="flex flex-wrap justify-center gap-2">
                {STARTER_WORDS.map((w, i) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => add({ kind: 'word', text: w, size: 'square', tone: TONES[i % 3] })}
                    className="rounded-full border border-sand-deep px-3.5 py-1.5 text-[13px] text-ink-muted transition-colors hover:border-mocha hover:text-cocoa"
                  >
                    + {w}
                  </button>
                ))}
              </div>
            </div>
          }
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={board.map((b) => b.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-flow-row-dense auto-rows-[96px] grid-cols-2 gap-3 md:auto-rows-[120px] md:grid-cols-4 md:gap-4">
              {board.map((item) => (
                <SortableTile key={item.id} item={item} onEdit={() => setComposer({ kind: item.kind as 'quote' | 'word', item })} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Composer state={composer} onClose={() => setComposer(null)} />
    </div>
  );
}

function SortableTile({ item, onEdit }: { item: BoardItem; onEdit: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const update = usePlanner((s) => s.updateBoardItem);
  const remove = usePlanner((s) => s.removeBoardItem);
  const restore = usePlanner((s) => s.restoreBoardItem);
  const replaceRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const cycle = <T,>(arr: T[], v: T) => arr[(arr.indexOf(v) + 1) % arr.length];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx(
        'group relative overflow-hidden rounded-card bg-sand-soft',
        sizeClass(item.size),
        isDragging && 'z-20 shadow-lift ring-2 ring-mocha',
      )}
    >
      <div {...attributes} {...listeners} aria-label="اسحب لتغيير المكان" className="h-full w-full cursor-grab touch-manipulation active:cursor-grabbing">
        <TileContent item={item} />
      </div>

      <div className="pointer-events-none absolute inset-x-2 top-2 flex justify-between opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        <span className="pointer-events-auto hidden h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink-muted shadow-sm backdrop-blur md:flex" aria-hidden>
          <GripVertical size={15} />
        </span>
        <div className="pointer-events-auto flex gap-1 rounded-full bg-white/90 p-1 shadow-sm backdrop-blur">
          <TileBtn label="تغيير الحجم" onClick={() => update(item.id, { size: cycle(SIZES, item.size) })}>
            <Maximize2 size={14} />
          </TileBtn>
          {item.kind === 'image' ? (
            <TileBtn label="استبدال الصورة" onClick={() => replaceRef.current?.click()}>
              <RefreshCw size={14} />
            </TileBtn>
          ) : (
            <>
              <TileBtn label="تغيير اللون" onClick={() => update(item.id, { tone: cycle(TONES, item.tone) })}>
                <Paintbrush size={14} />
              </TileBtn>
              <TileBtn label="تعديل النص" onClick={onEdit}>
                <Pencil size={14} />
              </TileBtn>
            </>
          )}
          <TileBtn
            label="حذف"
            danger
            onClick={() => {
              const r = remove(item.id);
              if (!r) return;
              let undone = false;
              toast({ message: 'حُذف من اللوحة', action: { label: 'تراجع', run: () => { undone = true; restore(r.item, r.index); } } });
              // free storage once the undo window has passed
              if (r.item.imageId) setTimeout(() => !undone && deleteImage(r.item.imageId!), 5500);
            }}
          >
            <Trash2 size={14} />
          </TileBtn>
        </div>
      </div>
      {item.kind === 'image' && (
        <input
          ref={replaceRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            const newId = await saveImage(f);
            const old = item.imageId;
            update(item.id, { imageId: newId });
            if (old) deleteImage(old);
          }}
        />
      )}
    </div>
  );
}

function TileBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className={cx('flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-sand-soft', danger ? 'hover:text-[#C2334D]' : 'hover:text-cocoa')}
    >
      {children}
    </button>
  );
}

function Composer({ state, onClose }: { state: { kind: 'quote' | 'word'; item?: BoardItem } | null; onClose: () => void }) {
  return (
    <Sheet open={!!state} onClose={onClose} title={state?.kind === 'word' ? (state.item ? 'تعديل الكلمة' : 'كلمة تعبّر عن حلمك') : state?.item ? 'تعديل العبارة' : 'عبارة تحفيزية'} subtitle={state?.kind === 'word' ? 'كلمة أو كلمتان تختصران ما تريد أن تكونه.' : 'جملة تقرؤها في الأيام الصعبة.'}>
      {state && <ComposerForm key={state.item?.id ?? state.kind} state={state} onClose={onClose} />}
    </Sheet>
  );
}

function ComposerForm({ state, onClose }: { state: { kind: 'quote' | 'word'; item?: BoardItem }; onClose: () => void }) {
  const add = usePlanner((s) => s.addBoardItem);
  const update = usePlanner((s) => s.updateBoardItem);
  const [text, setText] = useState(state.item?.text ?? '');
  const [tone, setTone] = useState<BoardTone>(state.item?.tone ?? (state.kind === 'quote' ? 'sand' : 'paper'));
  const [error, setError] = useState('');
  const isWord = state.kind === 'word';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setError(isWord ? 'اكتب الكلمة أولًا.' : 'اكتب العبارة أولًا.');
    if (state.item) update(state.item.id, { text: text.trim(), tone });
    else add({ kind: state.kind, text: text.trim(), tone, size: isWord ? 'square' : 'wide' });
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <Field label={isWord ? 'الكلمة' : 'العبارة'} htmlFor="composer-text" error={error}>
        {isWord ? (
          <TextInput id="composer-text" data-autofocus value={text} maxLength={24} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder="مثلًا: طمأنينة" />
        ) : (
          <AutoTextarea id="composer-text" data-autofocus minRows={3} maxLength={180} value={text} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder="مثلًا: خطوة صغيرة كل يوم تصنع سنة مختلفة." />
        )}
      </Field>
      <Field label="الخلفية">
        <Segmented name="الخلفية" value={tone} onChange={setTone} options={[{ id: 'paper', label: 'أبيض' }, { id: 'sand', label: 'أصفر' }, { id: 'cocoa', label: 'بنفسجي' }]} />
      </Field>
      <div className="overflow-hidden rounded-card" aria-hidden>
        <div className={cx(isWord ? 'h-32' : 'h-40')}>
          <TileContent item={{ id: 'preview', kind: state.kind, text: text || (isWord ? 'طمأنينة' : 'خطوة صغيرة كل يوم تصنع سنة مختلفة.'), tone, size: 'square' }} compact />
        </div>
      </div>
      <Button type="submit" className="w-full">
        {state.item ? 'حفظ التعديل' : 'إضافة إلى اللوحة'}
      </Button>
    </form>
  );
}

function MoodboardArt() {
  return (
    <svg width="120" height="84" viewBox="0 0 120 84" fill="none" aria-hidden>
      <rect x="1" y="1" width="36" height="50" rx="8" stroke="currentColor" strokeWidth="1.2" />
      <rect x="43" y="1" width="76" height="34" rx="8" stroke="currentColor" strokeWidth="1.2" />
      <rect x="43" y="41" width="34" height="42" rx="8" stroke="currentColor" strokeWidth="1.2" />
      <rect x="83" y="41" width="36" height="42" rx="8" fill="#D4CDFF" />
      <rect x="1" y="57" width="36" height="26" rx="8" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" />
      <path d="M8 40l9-10 7 7 5-4 6 7" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="27" cy="13" r="4" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
