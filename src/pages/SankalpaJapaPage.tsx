import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { NaturalBackButton } from '../components/nav/NaturalBackButton';
import { ManualMalaJapaPad } from '../components/japamCounter/ManualMalaJapaPad';
import { SankalpaProgressBar } from '../components/sankalpa/SankalpaProgressBar';
import { getDeity, resolveDeityId } from '../data/deities';
import { currentSankalpaDuty, sankalpaProgress } from '../lib/sankalpaPlan';
import { useSankalpaStore } from '../store/sankalpaStore';
import { useJapaStore } from '../store/japaStore';
import { useAuthStore } from '../store/authStore';
import { useManualJapaTouchLock } from '../hooks/useManualJapaTouchLock';
import { ensureMantraPreloaded, playMantraOnce, primeAudio } from '../hooks/useSound';
import { pulseMalaBeadTouchHaptic } from '../lib/malaHaptics';

export function SankalpaJapaPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const record = useSankalpaStore((s) => s.record);
  const load = useSankalpaStore((s) => s.load);
  const deityId = resolveDeityId(searchParams.get('deity'));
  const duty = useMemo(() => {
    if (!record || !deityId) return null;
    return record.duties.find((d) => d.deityId === deityId) ?? null;
  }, [record, deityId]);
  const pendingRef = useRef(0);
  const flushTimer = useRef<number | null>(null);
  const [session, setSession] = useState(0);
  const [pending, setPending] = useState(0);

  useManualJapaTouchLock(Boolean(duty && duty.done < duty.target));

  useEffect(() => {
    void load(user?.uid);
  }, [load, user?.uid]);

  useEffect(() => {
    if (!record) return;
    const current = currentSankalpaDuty(record.duties);
    if (!deityId || !duty) {
      navigate('/sankalpa', { replace: true });
      return;
    }
    if (current && current.deityId !== deityId) {
      navigate(`/sankalpa/japa?deity=${encodeURIComponent(current.deityId)}`, { replace: true });
    }
  }, [record, deityId, duty, navigate]);

  useEffect(() => {
    if (!deityId) return;
    primeAudio();
    ensureMantraPreloaded(deityId);
  }, [deityId]);

  const flush = useCallback(async () => {
    const n = pendingRef.current;
    if (!deityId || n <= 0) return;
    pendingRef.current = 0;
    setPending(0);
    useJapaStore.getState().addJapa(deityId, n);
    await useSankalpaStore.getState().flush();
  }, [deityId]);

  const countOne = useCallback(() => {
    if (!duty || !deityId) return;
    if (duty.done + pendingRef.current >= duty.target) return;
    pendingRef.current += 1;
    setPending(pendingRef.current);
    setSession((s) => s + 1);
    pulseMalaBeadTouchHaptic();
    void playMantraOnce(deityId);
    if (flushTimer.current) window.clearTimeout(flushTimer.current);
    flushTimer.current = window.setTimeout(() => {
      void flush();
    }, 400);
  }, [duty, deityId, flush]);

  useEffect(() => {
    return () => {
      if (flushTimer.current) window.clearTimeout(flushTimer.current);
      void flush();
    };
  }, [flush]);

  useEffect(() => {
    if (!record || !duty) return;
    if (duty.done >= duty.target) {
      const next = currentSankalpaDuty(record.duties);
      if (next) navigate(`/sankalpa/japa?deity=${encodeURIComponent(next.deityId)}`, { replace: true });
      else navigate('/sankalpa', { replace: true });
    }
  }, [record, duty, navigate]);

  if (!record || !duty || !deityId) {
    return (
      <div className="relative min-h-screen flex items-center justify-center">
        <p className="text-amber-400 text-sm">{t('common.loading')}</p>
      </div>
    );
  }

  const deity = getDeity(deityId);
  const shownDone = Math.min(duty.target, duty.done + pending);
  const progress = sankalpaProgress(
    record.duties.map((d) => (d.deityId === deityId ? { ...d, done: shownDone } : d)),
  );

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center px-3 pt-3 pb-6">
      <div className="relative z-10 w-full max-w-sm flex flex-col items-stretch">
        <NaturalBackButton fallback="/sankalpa" />
        <p className="text-center text-[10px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
          {t('sankalpa.kicker', { defaultValue: 'Sankalpa' })}
        </p>
        <h1 className="text-center text-xl font-bold text-amber-300 mt-1" style={{ fontFamily: 'serif' }}>
          {t(`deities.${deity.id}`)}
        </h1>
        <p className="text-center text-amber-100/70 text-xs mt-1">{record.wish}</p>
        <p className="text-center text-amber-100 text-xs mt-1 leading-snug">
          {t('sankalpa.fulfillWith', {
            defaultValue: 'This wish will be fulfilled with {{japas}}.',
            japas: t('sankalpa.japaWith', {
              defaultValue: '{{deity}} japa',
              deity: t(`deities.${deity.id}`),
            }),
          })}
        </p>
        <p className="text-center text-amber-200 text-sm mt-3">
          {shownDone.toLocaleString()} / {duty.target.toLocaleString()}
        </p>
        <div className="mt-2">
          <SankalpaProgressBar pct={progress.pct} done={progress.done} target={progress.target} />
        </div>
        <div className="mt-6 flex justify-center">
          <ManualMalaJapaPad onBead={countOne} sessionCount={session} sessionTarget={duty.target} />
        </div>
        <button
          type="button"
          onClick={countOne}
          className="mt-4 mx-auto rounded-full border border-amber-300/50 px-5 py-2 text-amber-100 text-sm"
        >
          {t('sankalpa.tapJapa', { defaultValue: 'Japa' })}
        </button>
        <p className="text-center text-amber-200/60 text-[11px] mt-3">
          {t('sankalpa.japaHint', {
            defaultValue: 'Each bead counts. The game also counts. Both add to this wish.',
          })}
        </p>
      </div>
    </div>
  );
}
