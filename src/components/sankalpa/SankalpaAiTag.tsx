import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import evalReport from '../../data/sankalpaEval.json';

type SankalpaAiTagProps = {
  align?: 'left' | 'center';
};

export function SankalpaAiTag({ align = 'center' }: SankalpaAiTagProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const tipId = useId();
  const unseenPct = evalReport.unseenIntent?.pct;
  const harmPct = evalReport.unseenHarm?.pct;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={`relative inline-flex ${align === 'left' ? 'justify-start' : 'justify-center'}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        if (!pinned) setOpen(false);
      }}
    >
      <button
        type="button"
        className="rounded-full border border-amber-300/70 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200"
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        onMouseEnter={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setPinned((value) => {
            const next = !value;
            setOpen(next);
            return next;
          });
        }}
      >
        {t('sankalpa.aiTag', { defaultValue: 'AI powered' })}
      </button>
      {open ? (
        <span
          id={tipId}
          role="tooltip"
          className={`absolute top-full z-40 mt-1 w-56 rounded-lg border border-amber-400/50 bg-black/95 px-2.5 py-2 text-left text-[11px] leading-snug text-amber-100 shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${
            align === 'left' ? 'left-0' : 'left-1/2 -translate-x-1/2'
          }`}
        >
          <span className="block font-semibold text-amber-200">
            {t('sankalpa.aiTitle', { defaultValue: 'Japam in-house AI' })}
          </span>
          <span className="mt-1 block">
            {t('sankalpa.aiBody', {
              defaultValue:
                'This small model is trained and owned by Japam. It reads your wish, names the japa, and blocks wishes that harm others.',
            })}
          </span>
          {typeof unseenPct === 'number' ? (
            <span className="mt-1 block text-amber-200/80">
              {t('sankalpa.aiScore', {
                defaultValue: 'Unseen wish check: {{intent}}% intent, {{harm}}% harm blocking.',
                intent: unseenPct,
                harm: harmPct,
              })}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
