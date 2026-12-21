import { MONTHS } from '../lib/content';
import { cx } from '../lib/utils';

/** The progress indicator: the year as a ruler of 12 months that fills as the plan is completed. */
export function YearRuler({ value, className, showLabels = false }: { value: number; className?: string; showLabels?: boolean }) {
  const filledMonths = (value / 100) * 12;
  return (
    <div
      className={cx('relative', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-label="نسبة اكتمال الخطة"
    >
      <div className="relative h-[3px] rounded-full bg-sand">
        <div
          className="absolute inset-y-0 right-0 rounded-full bg-cocoa transition-[width] duration-700 ease-[cubic-bezier(.2,.7,.2,1)]"
          style={{ width: `${value}%` }}
        />
      </div>
      <div className="absolute inset-x-0 top-0" aria-hidden>
        {Array.from({ length: 11 }, (_, k) => k + 1).map((i) => (
          <span
            key={i}
            className={cx('absolute top-[-3px] h-[9px] w-px transition-colors duration-500', i <= filledMonths ? 'bg-cocoa' : 'bg-sand-deep')}
            style={{ right: `${(i / 12) * 100}%` }}
          />
        ))}
      </div>
      {showLabels && (
        <div className="mt-3 grid grid-cols-12 text-[11px] text-ink-faint" aria-hidden>
          {MONTHS.map((m, i) => (
            <span key={m} className={cx('text-center transition-colors', i < Math.round(filledMonths) && 'text-cocoa')}>
              {m.slice(0, 3)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
