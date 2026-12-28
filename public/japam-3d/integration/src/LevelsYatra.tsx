import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WorldMap } from '../map/WorldMap';
import { BottomNav } from '../nav/BottomNav';
import { NaturalBackButton } from '../nav/NaturalBackButton';
import { DEITIES } from '../../data/deities';
import { LEVELS } from '../../data/levels';
import { getFirstLockedLevelIndex, LAST_LEVEL_INDEX } from '../../lib/levelGates';
import { progressKey, useProgressStore } from '../../store/progressStore';
import { useUnlockStore } from '../../store/unlockStore';
import type { GameMode } from '../../types';
import { JapamWorld } from './JapamWorld';
import { JAPAM_3D_ON, type Japam3DWorld } from './japam3d';

type Props = { onSelectLevel: (index: number, mode: GameMode) => void };
const VIEW_KEY = 'japam_levels_view';
/** The ending after level 1000 plays by itself once for each mode; later a tap on the vimana plays it again. */
const endingKey = (mode: GameMode) => `japam_levels_ending_${mode}`;
const LAST = 999;
const SOUND_KEY = 'japam_levels_sound';
/** For this visit only: the mode that was open, and the level each mode stood at when the path was last seen. */
const MODE_KEY = 'japam_levels_mode', seenKey = (mode: GameMode) => `japam_levels_seen_${mode}`;
const recall = (key: string) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { sessionStorage.setItem(key, value); } catch { /* private mode */ } };
/** The level just finished in the game, or null. The path opens there first, so that its lamps and bells are seen before the walk goes on. */
const justFinished = (mode: GameMode, current: number) => { const v = recall(seenKey(mode)); return v !== null && Number(v) === current - 1 ? current - 1 : null; };
type Lock = { levelIndex: number; pro: boolean };

/** The 3D path, with today's WorldMap one tap away as the list. Same rules: nothing here decides who may play. */
export function LevelsYatra({ onSelectLevel }: Props) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<GameMode>(() => { const m = recall(MODE_KEY); return DEITIES.some((d) => d.id === m) ? (m as GameMode) : 'general'; });
  const [list, setList] = useState(() => { try { return localStorage.getItem(VIEW_KEY) === 'list'; } catch { return false; } });
  const [world, setWorld] = useState<Japam3DWorld | null>(null);
  const { levelProgress, getCurrentLevelIndex } = useProgressStore();
  const levelsUnlocked = useUnlockStore((s) => s.levelsUnlocked);
  const revealedMax = LAST_LEVEL_INDEX;
  const current = getCurrentLevelIndex(mode);
  const firstLock = getFirstLockedLevelIndex(mode);

  const [lock, setLock] = useState<Lock | null>(null);
  /** What is drawn may wait a moment at the finished level. Playing, locks and the paywall always use `current`. */
  const [held, setHeld] = useState<number | null>(() => justFinished(mode, current));
  useEffect(() => {
    if (held === null || !world) return;
    const t = setTimeout(() => setHeld(null), 900);
    return () => clearTimeout(t);
  }, [held, world]);
  useEffect(() => { if (held === null) remember(seenKey(mode), String(current)); }, [held, mode, current]);
  const changeMode = (m: GameMode) => { if (m === mode) return; remember(MODE_KEY, m); setHeld(justFinished(m, getCurrentLevelIndex(m))); setLock(null); setMode(m); };

  const progress = useMemo(() => ({
    mode,
    deityId: mode === 'general' ? 'ganesh' : mode,
    currentLevelIndex: held ?? current,
    completedLevelIndexes: LEVELS.flatMap((l, i) => (levelProgress[progressKey(mode, l.id)] && i !== held ? [i] : [])),
    lockedFromIndex: levelsUnlocked === true ? undefined : firstLock,
    revealedMaxIndex: revealedMax,
  }), [mode, current, held, levelProgress, levelsUnlocked, firstLock, revealedMax]);

  const [ending, setEnding] = useState(false);
  const latest = useRef(progress);
  useEffect(() => { latest.current = progress; }, [progress]);
  useEffect(() => {
    if (!world) return;
    const off = world.on('ending', (e) => {
      setEnding(e.phase !== 'closed');
      if (e.phase === 'start') try { localStorage.setItem(endingKey(latest.current.mode), '1'); } catch { /* private mode */ }
    });
    return () => { off(); setEnding(false); };
  }, [world]);
  /** Back from the game with level 1000 just finished: the world was not on screen then, so start the ending here. */
  useEffect(() => {
    const p = latest.current;
    if (!world || p.revealedMaxIndex < LAST || !p.completedLevelIndexes.includes(LAST)) return;
    try { if (localStorage.getItem(endingKey(mode))) return; } catch { return; }
    void world.focus('yatra.ending');
  }, [world, mode]);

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

  /** A tap on a level that is not open yet: say why, and offer the way back. */
  useEffect(() => {
    if (!world) return;
    const off = world.on('lockedLevel', (e) => setLock({ levelIndex: e.levelIndex, pro: e.state === 'pro' }));
    return () => { off(); };
  }, [world]);
  useEffect(() => {
    if (!lock) return;
    const t = setTimeout(() => setLock(null), 5000);
    return () => clearTimeout(t);
  }, [lock]);

  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; } });
  const soundNow = useRef(sound);
  useEffect(() => { soundNow.current = sound; }, [sound]);
  const toggleSound = () => setSound((on) => { try { localStorage.setItem(SOUND_KEY, on ? 'off' : 'on'); } catch { /* private mode */ } return !on; });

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
      <JapamWorld className="h-full w-full" options={{ scene: 'levels-yatra', locale: i18n.language, fallbackList: false, sound: () => soundNow.current, text: { pro: t('menu.pro') } }} progress={progress} onWorld={onWorld} onUnavailable={() => setList(true)} />
      {!ending && (<>
      <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <NaturalBackButton fallback="/menu" className="min-h-11 pr-3 text-sm text-amber-200" />
          <div className="flex gap-2">
            <button type="button" aria-pressed={sound} onClick={toggleSound} className="min-h-11 rounded-full bg-black/50 px-3 text-sm font-semibold text-amber-100 sm:px-4">
              {sound ? t('levels3d.soundOn', { defaultValue: 'Sound on' }) : t('levels3d.soundOff', { defaultValue: 'Sound off' })}
            </button>
            <button type="button" onClick={() => { setLock(null); void world?.focus('yatra.level.1000'); }} className="min-h-11 rounded-full bg-black/50 px-3 text-sm font-semibold text-amber-100 sm:px-4">
              {t('levels3d.jump', { defaultValue: 'Jump' })}
            </button>
            <button type="button" onClick={() => show(true)} className="min-h-11 rounded-full bg-black/50 px-3 text-sm font-semibold text-amber-100 sm:px-4">
              {t('levels3d.list', { defaultValue: 'List' })}
            </button>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={t('menu.levels')}>
          {[{ id: 'general' as GameMode, name: t('menu.general'), color: '#f59e0b' }, ...DEITIES.map((d) => ({ id: d.id as GameMode, name: t(`deities.${d.id}`), color: d.color }))].map((d) => (
            <button key={d.id} type="button" aria-pressed={mode === d.id} onClick={() => changeMode(d.id)} className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${mode === d.id ? 'font-semibold text-white ring-2 ring-amber-200' : 'bg-black/50 text-amber-100'}`} style={{ backgroundColor: mode === d.id ? d.color : undefined }}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 flex flex-col items-center gap-3 px-4">
        <div role="status" className="w-full max-w-sm">
          {lock && (
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200/40 bg-black/80 p-3 text-amber-50 shadow-xl">
              <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              <p className="flex-1 text-sm">
                {lock.pro
                  ? t('levels3d.lockedPro', { defaultValue: 'Level {{n}} needs Pro. Finish level {{current}} first.', n: lock.levelIndex + 1, current: playable + 1 })
                  : t('levels3d.locked', { defaultValue: 'Level {{n}} is locked. Finish level {{current}} first.', n: lock.levelIndex + 1, current: playable + 1 })}
              </p>
              <button type="button" onClick={() => { setLock(null); void world?.focus('yatra.current'); }} className="min-h-11 shrink-0 rounded-full bg-amber-500 px-4 text-sm font-semibold text-black">
                {t('levels3d.toCurrent', { defaultValue: 'My level' })}
              </button>
            </div>
          )}
        </div>
        <button type="button" onClick={() => select(playable)} className="min-h-12 rounded-full bg-amber-500 px-7 font-semibold text-black shadow-xl">
          {t('levels3d.play', { defaultValue: 'Play level {{n}}', n: playable + 1 })}
        </button>
      </div>
      <BottomNav />
      </>)}
    </div>
  );
}
