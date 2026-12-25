import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WorldMap } from '../map/WorldMap';
import { BottomNav } from '../nav/BottomNav';
import { NaturalBackButton } from '../nav/NaturalBackButton';
import { DEITIES } from '../../data/deities';
import { LEVELS } from '../../data/levels';
import { EPISODES } from '../../data/episodes';
import { getFirstLockedLevelIndex } from '../../lib/levelGates';
import { useLevelsConfigStore } from '../../store/levelsConfigStore';
import { progressKey, useProgressStore } from '../../store/progressStore';
import { useUnlockStore } from '../../store/unlockStore';
import type { GameMode } from '../../types';
import { JapamWorld } from './JapamWorld';
import { JAPAM_3D_ON, type Japam3DWorld } from './japam3d';

type Props = { onSelectLevel: (index: number, mode: GameMode) => void };
const VIEW_KEY = 'japam_levels_view';

/** The 3D path, with today's WorldMap one tap away as the list. Same rules: nothing here decides who may play. */
export function LevelsYatra({ onSelectLevel }: Props) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<GameMode>('general');
  const [list, setList] = useState(() => { try { return localStorage.getItem(VIEW_KEY) === 'list'; } catch { return false; } });
  const [world, setWorld] = useState<Japam3DWorld | null>(null);
  const { levelProgress, getCurrentLevelIndex } = useProgressStore();
  const levelsUnlocked = useUnlockStore((s) => s.levelsUnlocked);
  const loadLevelsConfig = useLevelsConfigStore((s) => s.load);
  const revealedMax = useLevelsConfigStore((s) => s.maxRevealedLevelIndex) ?? 49;
  const current = getCurrentLevelIndex(mode);
  const firstLock = getFirstLockedLevelIndex(mode);
  useEffect(() => { loadLevelsConfig(); }, [loadLevelsConfig]);

  const progress = useMemo(() => ({
    mode,
    deityId: mode === 'general' ? 'ganesh' : mode,
    currentLevelIndex: current,
    completedLevelIndexes: LEVELS.flatMap((l, i) => (levelProgress[progressKey(mode, l.id)] ? [i] : [])),
    lockedFromIndex: levelsUnlocked === true ? undefined : firstLock,
    revealedMaxIndex: revealedMax,
  }), [mode, current, levelProgress, levelsUnlocked, firstLock, revealedMax]);

  /** Exactly the check WorldMap makes before it calls onSelectLevel. */
  const select = useCallback((idx: number) => {
    const canPlay = idx <= current && idx <= revealedMax && (idx < firstLock || levelsUnlocked === true);
    const paywallGate = levelsUnlocked === false && idx === firstLock && current >= firstLock;
    if (canPlay || paywallGate) onSelectLevel(idx, mode);
  }, [current, revealedMax, firstLock, levelsUnlocked, onSelectLevel, mode]);

  useEffect(() => {
    if (!world) return;
    const off = world.on('selectLevel', (e) => select(e.levelIndex));
    return () => { off(); };
  }, [world, select]);

  const show = (asList: boolean) => { setList(asList); setWorld(null); try { localStorage.setItem(VIEW_KEY, asList ? 'list' : 'path'); } catch { /* private mode */ } };
  const onWorld = useCallback((w: Japam3DWorld) => { if (w.failed) setList(true); else setWorld(w); }, []);

  if (!JAPAM_3D_ON) return <WorldMap onSelectLevel={onSelectLevel} />;
  if (list) {
    return (
      <>
        <WorldMap onSelectLevel={onSelectLevel} />
        <button type="button" onClick={() => show(false)} className="fixed right-3 top-3 z-30 min-h-11 rounded-full bg-amber-500 px-4 text-sm font-semibold text-black shadow-lg">
          {t('levels3d.path', { defaultValue: '3D path' })}
        </button>
      </>
    );
  }
  const playable = Math.min(current, revealedMax);
  return (
    <div className="fixed inset-0 z-10 bg-[#1d0b12]">
      <JapamWorld className="h-full w-full" options={{ scene: 'levels-yatra', locale: i18n.language, fallbackList: false, text: { pro: t('menu.pro') }, episodeName: (id) => EPISODES[id - 1]?.name ?? `Sanathana ${id}` }} progress={progress} onWorld={onWorld} onUnavailable={() => setList(true)} />
      <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <NaturalBackButton fallback="/menu" className="min-h-11 pr-3 text-sm text-amber-200" />
          <button type="button" onClick={() => show(true)} className="min-h-11 rounded-full bg-black/50 px-4 text-sm font-semibold text-amber-100">
            {t('levels3d.list', { defaultValue: 'List' })}
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={t('menu.levels')}>
          {[{ id: 'general' as GameMode, name: t('menu.general'), color: '#f59e0b' }, ...DEITIES.map((d) => ({ id: d.id as GameMode, name: t(`deities.${d.id}`), color: d.color }))].map((d) => (
            <button key={d.id} type="button" aria-pressed={mode === d.id} onClick={() => setMode(d.id)} className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${mode === d.id ? 'font-semibold text-white ring-2 ring-amber-200' : 'bg-black/50 text-amber-100'}`} style={{ backgroundColor: mode === d.id ? d.color : undefined }}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 flex justify-center px-4">
        <button type="button" onClick={() => select(playable)} className="min-h-12 rounded-full bg-amber-500 px-7 font-semibold text-black shadow-xl">
          {t('levels3d.play', { defaultValue: 'Play level {{n}}', n: playable + 1 })}
        </button>
      </div>
      <BottomNav />
    </div>
  );
}
