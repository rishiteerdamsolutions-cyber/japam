import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { NaturalBackButton } from '../components/nav/NaturalBackButton';
import { BottomNav } from '../components/nav/BottomNav';
import { MenuMatchChantHeader } from '../components/layout/MenuMatchChantHeader';
import { PushableButton } from '../components/ui/PushableButton';
import { pushableFullWidthFrontClass } from '../lib/landingCtaStyles';
import { getDeity } from '../data/deities';
import { understandWish } from '../lib/sankalpaModel';
import { buildSankalpaPlan, currentSankalpaDuty, sankalpaProgress } from '../lib/sankalpaPlan';
import { useSankalpaStore } from '../store/sankalpaStore';
import { useAuthStore } from '../store/authStore';
import { SankalpaProgressBar } from '../components/sankalpa/SankalpaProgressBar';
import { SankalpaAiTag } from '../components/sankalpa/SankalpaAiTag';
import { trackProductUsage } from '../lib/productUsage';

export function SankalpaPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const record = useSankalpaStore((s) => s.record);
  const load = useSankalpaStore((s) => s.load);
  const savePlan = useSankalpaStore((s) => s.savePlan);
  const clear = useSankalpaStore((s) => s.clear);
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void load(user?.uid);
  }, [load, user?.uid]);

  const progress = useMemo(() => (record ? sankalpaProgress(record.duties) : null), [record]);
  const current = record ? currentSankalpaDuty(record.duties) : null;
  const fulfillJapas = record
    ? record.duties
        .map((d) =>
          t('sankalpa.japaWith', {
            defaultValue: '{{deity}} japa',
            deity: t(`deities.${d.deityId}`),
          }),
        )
        .join(', ')
    : '';

  const onUnderstand = async () => {
    const text = wish.trim();
    if (text.length < 3) {
      setError(t('sankalpa.needWish', { defaultValue: 'Write your wish in a few words.' }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const understood = await understandWish(text);
      if (understood.harmful) {
        setError(
          t('sankalpa.harmBlocked', {
            defaultValue: 'This wish cannot be taken as a sankalpa. Write a wish for your own good.',
          }),
        );
        return;
      }
      const plan = buildSankalpaPlan(text, understood);
      await savePlan(text, plan);
      trackProductUsage('action_sankalpa_saved');
    } catch {
      setError(t('sankalpa.modelFailed', { defaultValue: 'Could not read the wish. Try again.' }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center px-3 pt-3 pb-[max(5.5rem,env(safe-area-inset-bottom))] overflow-y-auto">
      <div className="relative z-10 w-full max-w-sm flex flex-col items-stretch">
        <MenuMatchChantHeader />
        <NaturalBackButton fallback="/menu" />
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mb-4 text-center">
          <div className="flex items-center justify-center gap-2">
            <p className="text-[10px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
              {t('sankalpa.kicker', { defaultValue: 'Sankalpa' })}
            </p>
            <SankalpaAiTag />
          </div>
          <h1 className="text-2xl font-bold text-amber-300 mt-1" style={{ fontFamily: 'serif' }}>
            {t('sankalpa.bannerTitle', { defaultValue: 'This wish will be fulfilled with this japa' })}
          </h1>
          <p className="text-amber-100/70 text-xs mt-1 leading-snug">
            {t('sankalpa.zoneHint', {
              defaultValue: 'Finish every japa named for this wish. Use the game, the mala, or both. There are no levels here.',
            })}
          </p>
        </motion.div>

        {!record && (
          <div className="rounded-2xl border border-amber-400/40 bg-black/30 p-3 space-y-3">
            <label className="block text-amber-100 text-sm font-medium" htmlFor="sankalpa-wish">
              {t('sankalpa.writeWish', { defaultValue: 'Write your wish' })}
            </label>
            <textarea
              id="sankalpa-wish"
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              maxLength={500}
              rows={4}
              className="w-full rounded-xl bg-black/40 border border-white/10 text-amber-50 text-sm p-3 focus:outline-none focus:border-amber-400/60"
              placeholder={t('sankalpa.wishPlaceholder', {
                defaultValue: 'Example: I want to pass my exams. Or: నాకు ఉద్యోగం కావాలి',
              })}
            />
            {error && <p className="text-red-300 text-xs">{error}</p>}
            <PushableButton
              type="button"
              fullWidth
              disabled={busy}
              onClick={() => void onUnderstand()}
              frontClassName={pushableFullWidthFrontClass}
            >
              {busy
                ? t('sankalpa.reading', { defaultValue: 'Reading your wish…' })
                : t('sankalpa.setVow', { defaultValue: 'See the japa for this wish' })}
            </PushableButton>
          </div>
        )}

        {record && progress && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-amber-400/40 bg-black/30 p-3">
              <p className="text-amber-200/70 text-[11px] uppercase tracking-wider">
                {t('sankalpa.yourWish', { defaultValue: 'Your wish' })}
              </p>
              <p className="text-amber-50 text-sm mt-1 leading-snug">{record.wish}</p>
              <p className="text-amber-200/80 text-xs mt-2">
                {t(record.reasonKey, {
                  defaultValue: t('sankalpa.reason.vow', {
                    defaultValue: 'This wish is taken as a vow.',
                  }),
                })}
              </p>
              <p className="text-amber-100 text-sm mt-2 leading-snug font-medium">
                {t('sankalpa.fulfillWith', {
                  defaultValue: 'This wish will be fulfilled with {{japas}}.',
                  japas: fulfillJapas,
                })}
              </p>
              <p className="text-amber-300/80 text-[11px] mt-1">
                {t('sankalpa.severityLine', {
                  defaultValue: 'Wish strength {{n}} of 4. The japa count follows this.',
                  n: record.severity,
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-400/40 bg-black/30 p-3 space-y-2">
              <p className="text-amber-100 text-sm font-semibold">
                {t('sankalpa.insistedJapa', { defaultValue: 'Japa to complete' })}
              </p>
              {record.duties.map((d) => {
                const deity = getDeity(d.deityId);
                const deityName = t(`deities.${d.deityId}`);
                return (
                  <div key={d.deityId} className="flex items-center gap-2">
                    <img src={deity.image} alt="" className="w-9 h-9 rounded-full object-cover border border-amber-300/40" />
                    <div className="min-w-0 flex-1">
                      <p className="text-amber-50 text-sm truncate">{deityName}</p>
                      <p className="text-amber-200/70 text-[11px]">
                        {d.done.toLocaleString()} / {d.target.toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
              <SankalpaProgressBar
                pct={progress.pct}
                done={progress.done}
                target={progress.target}
                complete={record.status === 'complete'}
              />
              {record.status === 'complete' ? (
                <p className="text-emerald-300 text-sm leading-snug">
                  {t('sankalpa.completeHope', {
                    defaultValue: 'The japa for this wish is complete. Keep faith. The wish may realise soon.',
                  })}
                </p>
              ) : (
                <p className="text-amber-100/70 text-xs">
                  {t('sankalpa.inProgress', {
                    defaultValue: 'Japa for this wish is in progress. Game, mala, or a mix all count.',
                  })}
                </p>
              )}
            </div>

            {record.intent === 'health' && (
              <p className="text-amber-200/70 text-[11px] leading-snug px-1">
                {t('sankalpa.healthNote', {
                  defaultValue: 'Japa is for strength and hope. Keep medical care alongside it.',
                })}
              </p>
            )}

            {record.status === 'active' && current && (
              <div className="flex flex-col gap-2">
                <p className="text-center text-amber-100 text-sm font-medium">
                  {t('sankalpa.startJapa', {
                    defaultValue: 'Do {{deity}} japa',
                    deity: t(`deities.${current.deityId}`),
                  })}
                </p>
                <p className="text-center text-amber-200/70 text-[11px]">
                  {t('sankalpa.chooseWay', {
                    defaultValue: 'Use the game, the mala, or both. Every japa of this deity counts.',
                  })}
                </p>
                <div className="mt-1 flex flex-col gap-4">
                  <PushableButton
                    type="button"
                    fullWidth
                    onClick={() => {
                      trackProductUsage('action_sankalpa_playful');
                      navigate(
                        `/game?mode=${encodeURIComponent(current.deityId)}&level=0&sankalpa=1`,
                      );
                    }}
                    frontClassName={pushableFullWidthFrontClass}
                  >
                    {t('sankalpa.playful', { defaultValue: 'Playful' })}
                    {' · '}
                    {t('sankalpa.playfulHint', { defaultValue: 'The match-3 japa game' })}
                  </PushableButton>
                  <PushableButton
                    type="button"
                    fullWidth
                    onClick={() => {
                      trackProductUsage('action_sankalpa_regular');
                      navigate(`/sankalpa/japa?deity=${encodeURIComponent(current.deityId)}`);
                    }}
                    frontClassName={pushableFullWidthFrontClass}
                  >
                    {t('sankalpa.regular', { defaultValue: 'Regular' })}
                    {' · '}
                    {t('sankalpa.regularHint', { defaultValue: 'The japa mala' })}
                  </PushableButton>
                </div>
              </div>
            )}

            <button
              type="button"
              className="text-amber-300/80 text-xs underline self-center"
              onClick={() => {
                void clear();
                setWish('');
              }}
            >
              {record.status === 'complete'
                ? t('sankalpa.newWish', { defaultValue: 'Write a new wish' })
                : t('sankalpa.replaceWish', { defaultValue: 'Replace this wish' })}
            </button>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
