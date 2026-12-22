import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { trackProductUsage } from '../../lib/productUsage';
import { useSankalpaStore } from '../../store/sankalpaStore';
import { sankalpaProgress } from '../../lib/sankalpaPlan';
import { SankalpaAiTag } from '../sankalpa/SankalpaAiTag';

export function SankalpaMenuBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const record = useSankalpaStore((s) => s.record);
  const progress = record ? sankalpaProgress(record.duties) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative w-full shrink-0 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-500/30 via-yellow-400/20 to-amber-600/30 px-3 py-2.5 text-left shadow-[0_0_24px_rgba(251,191,36,0.28)]"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            trackProductUsage('action_menu_sankalpa');
            navigate('/sankalpa');
          }}
          className="text-[10px] uppercase tracking-[0.18em] text-amber-200/90 font-semibold"
        >
          {t('sankalpa.kicker', { defaultValue: 'Sankalpa' })}
        </button>
        <SankalpaAiTag align="left" />
      </div>
      <button
        type="button"
        onClick={() => {
          trackProductUsage('action_menu_sankalpa');
          navigate('/sankalpa');
        }}
        className="mt-0.5 w-full text-left"
        aria-label={t('sankalpa.bannerAria', { defaultValue: 'Sankalpa. This wish will be fulfilled with this japa' })}
      >
        <p className="text-amber-50 text-base sm:text-lg font-bold leading-tight" style={{ fontFamily: 'serif' }}>
          {t('sankalpa.bannerTitle', { defaultValue: 'This wish will be fulfilled with this japa' })}
        </p>
        <p className="text-amber-100/80 text-[11px] mt-0.5 leading-snug">
          {record?.status === 'active' && progress
            ? t('sankalpa.bannerActive', {
                defaultValue: 'Your sankalpa japa is {{pct}}% complete. Continue the japa.',
                pct: progress.pct,
              })
            : record?.status === 'complete'
              ? t('sankalpa.bannerComplete', {
                  defaultValue: 'Sankalpa japa is complete. Stay hopeful. The wish may realise soon.',
                })
              : t('sankalpa.bannerIdle', {
                  defaultValue: 'Write your wish. You will see which japa this wish needs.',
                })}
        </p>
      </button>
    </motion.div>
  );
}
