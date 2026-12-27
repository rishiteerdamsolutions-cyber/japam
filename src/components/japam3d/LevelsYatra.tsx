import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WorldMap } from '../map/WorldMap';
import { BottomNav } from '../nav/BottomNav';
import { NaturalBackButton } from '../nav/NaturalBackButton';
import { DEITIES } from '../../data/deities';
import { LEVELS } from '../../data/levels';
import { EPISODES } from '../../data/episodes';
import { getFirstLockedLevelIndex, LAST_LEVEL_INDEX } from '../../lib/levelGates';
import { progressKey, useProgressStore } from '../../store/progressStore';
import { useUnlockStore } from '../../store/unlockStore';
import type { GameMode } from '../../types';
import { JapamWorld } from './JapamWorld';
import { JAPAM_3D_ON, type Japam3DProgress, type Japam3DWorld } from './japam3d';

type Props = { onSelectLevel: (index: number, mode: GameMode) => void };
const VIEW_KEY = 'japam_levels_view';
const SOUND_KEY = 'japam_levels_sound';
/** The ending after level 1000 plays by itself once for each mode; later a tap on the vimana plays it again. */
const endingKey = (mode: GameMode) => `japam_levels_ending_${mode}`;
const seenKey = (mode: GameMode) => `japam_levels_seen_${mode}`;
const PENDING_KEY = 'japam_levels_celebrate';
const LAST = 999;

type PendingCelebration = { mode: GameMode; from: number };

function readSeen(mode: GameMode): number | null {
  try {
    const raw = sessionStorage.getItem(seenKey(mode));
    if (raw == null || raw === '') return null;
    const n = Number(raw);
    return Number.isInteger(n) ? n : null;
  } catch {
    return null;
  }
}

function writeSeen(mode: GameMode, index: number) {
  try { sessionStorage.setItem(seenKey(mode), String(index)); } catch { /* private mode */ }
}

function readPending(): PendingCelebration | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCelebration;
    if (!parsed || typeof parsed.from !== 'number' || !parsed.mode) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writePending(pending: PendingCelebration | null) {
  try {
    if (pending) sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch { /* private mode */ }
}

function readSoundOn(): boolean {
  try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch { return true; }
}

/** The 3D path, with today's WorldMap one tap away as the list. Same rules: nothing here decides who may play. */
export function LevelsYatra({ onSelectLevel }: Props) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<GameMode>('general');
  const [list, setList] = useState(() => { try { return localStorage.getItem(VIEW_KEY) === 'list'; } catch { return false; } });
  const [world, setWorld] = useState<Japam3DWorld | null>(null);
  const [ending, setEnding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(readSoundOn);
  const [heardTap, setHeardTap] = useState(false);
  const { levelProgress, getCurrentLevelIndex, loaded } = useProgressStore();
  const levelsUnlocked = useUnlockStore((s) => s.levelsUnlocked);
  const current = getCurrentLevelIndex(mode);
  const firstLock = getFirstLockedLevelIndex(mode);
  const progressReady = loaded && levelsUnlocked !== null;

  const progress = useMemo(() => ({
    mode,
    deityId: mode === 'general' ? 'ganesh' : mode,
    currentLevelIndex: current,
    completedLevelIndexes: LEVELS.flatMap((l, i) => (levelProgress[progressKey(mode, l.id)] ? [i] : [])),
    lockedFromIndex: levelsUnlocked === true ? undefined : firstLock,
    revealedMaxIndex: LAST_LEVEL_INDEX,
  }), [mode, current, levelProgress, levelsUnlocked, firstLock]);

  const [shown, setShown] = useState<Japam3DProgress | null>(null);
  const celebrating = useRef(false);
  const opened = useRef(false);
  const soundOnRef = useRef(soundOn);
  const currentRef = useRef(current);
  const modeRef = useRef(mode);
  const latest = useRef(progress);
  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);
  useEffect(() => { currentRef.current = current; }, [current]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { latest.current = progress; }, [progress]);

  useEffect(() => {
    if (!progressReady) return;
    if (opened.current) {
      celebrating.current = false;
      setShown(progress);
      return;
    }
    opened.current = true;
    const pending = readPending();
    const seen = readSeen(mode);
    const from = pending?.mode === mode && current === pending.from + 1
      ? pending.from
      : seen !== null && current === seen + 1
        ? seen
        : null;
    if (from !== null) {
      celebrating.current = true;
      writePending({ mode, from });
      setShown({
        ...progress,
        currentLevelIndex: from,
        completedLevelIndexes: progress.completedLevelIndexes.filter((i) => i !== from),
      });
      return;
    }
    celebrating.current = false;
    writePending(null);
    writeSeen(mode, current);
    setShown(progress);
    // Decide the opening picture once per mode, from the progress that is already loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, progressReady]);

  useEffect(() => {
    if (!progressReady || !opened.current || celebrating.current) return;
    setShown(progress);
  }, [progress, progressReady]);

  useEffect(() => () => { writeSeen(modeRef.current, currentRef.current); }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!world) return;
    const off = world.on('ending', (e) => {
      setEnding(e.phase !== 'closed');
      if (e.phase === 'start') try { localStorage.setItem(endingKey(latest.current.mode ?? 'general'), '1'); } catch { /* private mode */ }
    });
    return () => { off(); setEnding(false); };
  }, [world]);

  /** Back from the game with level 1000 just finished: the world was not on screen then, so start the ending here. */
  useEffect(() => {
    const p = latest.current;
    if (!world || (p.revealedMaxIndex ?? 0) < LAST || !p.completedLevelIndexes?.includes(LAST)) return;
    try { if (localStorage.getItem(endingKey(mode))) return; } catch { return; }
    void world.focus('yatra.ending');
  }, [world, mode]);

  /** Host decides entry: reached levels with a plan open the game; Pro locks go to the page handler. */
  const select = useCallback((idx: number) => {
    onSelectLevel(idx, mode);
  }, [onSelectLevel, mode]);

  useEffect(() => {
    if (!world) return;
    const offSelect = world.on('selectLevel', (e) => select(e.levelIndex));
    const offLocked = world.on('lockedLevel', (e) => {
      if (e.state === 'pro' || e.state === 'pro-gate') {
        const reachedFirstPro = e.levelIndex === firstLock && current >= firstLock && levelsUnlocked !== true;
        if (reachedFirstPro || e.state === 'pro-gate') {
          select(e.levelIndex);
          return;
        }
        setNotice(t('levels3d.laterPro', { defaultValue: 'This level needs Pro. Finish the earlier levels first' }));
        return;
      }
      setNotice(t('levels3d.finishFirst', { defaultValue: 'Finish level {{n}} first', n: current + 1 }));
    });
    return () => { offSelect(); offLocked(); };
  }, [world, select, firstLock, current, levelsUnlocked, t]);

  const show = (asList: boolean) => { setList(asList); setWorld(null); try { localStorage.setItem(VIEW_KEY, asList ? 'list' : 'path'); } catch { /* private mode */ } };
  const onWorld = useCallback((w: Japam3DWorld) => {
    if (w.failed) { setList(true); return; }
    setWorld(w);
    const real = latest.current;
    const pending = readPending();
    const replay = pending && pending.mode === real.mode && real.currentLevelIndex === pending.from + 1;
    if (!replay && !celebrating.current) return;
    celebrating.current = false;
    w.setProgress(real);
    setShown(real);
    writePending(null);
    writeSeen((real.mode as GameMode) || modeRef.current, real.currentLevelIndex ?? currentRef.current);
  }, []);

  const toggleSound = () => {
    setSoundOn((on) => {
      const next = !on;
      try { localStorage.setItem(SOUND_KEY, next ? '1' : '0'); } catch { /* private mode */ }
      return next;
    });
  };

  if (!JAPAM_3D_ON) return <WorldMap onSelectLevel={onSelectLevel} />;
  if (!progressReady || !shown) {
    return <div className="fixed inset-0 z-10 bg-[#1d0b12]" aria-busy="true" />;
  }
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
  const playable = current;
  return (
    <div className="fixed inset-0 z-10 bg-[#1d0b12]" onPointerDown={() => setHeardTap(true)}>
      <JapamWorld
        className="h-full w-full"
        options={{
          scene: 'levels-yatra',
          locale: i18n.language,
          fallbackList: false,
          text: { pro: t('menu.pro') },
          episodeName: (id) => EPISODES[id - 1]?.name ?? `Sanathana ${id}`,
          sound: () => soundOnRef.current,
        }}
        progress={shown}
        onWorld={onWorld}
        onUnavailable={() => setList(true)}
      />
      {!ending && (<>
      <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <NaturalBackButton fallback="/menu" className="min-h-11 pr-3 text-sm text-amber-200" />
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleSound} aria-pressed={soundOn} className="min-h-11 rounded-full bg-black/50 px-4 text-sm font-semibold text-amber-100">
              {soundOn ? t('levels3d.soundOn', { defaultValue: 'Sound on' }) : t('levels3d.soundOff', { defaultValue: 'Sound off' })}
            </button>
            <button type="button" onClick={() => show(true)} className="min-h-11 rounded-full bg-black/50 px-4 text-sm font-semibold text-amber-100">
              {t('levels3d.list', { defaultValue: 'List' })}
            </button>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={t('menu.levels')}>
          {[{ id: 'general' as GameMode, name: t('menu.general'), color: '#f59e0b' }, ...DEITIES.map((d) => ({ id: d.id as GameMode, name: t(`deities.${d.id}`), color: d.color }))].map((d) => (
            <button key={d.id} type="button" aria-pressed={mode === d.id} onClick={() => setMode(d.id)} className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${mode === d.id ? 'font-semibold text-white ring-2 ring-amber-200' : 'bg-black/50 text-amber-100'}`} style={{ backgroundColor: mode === d.id ? d.color : undefined }}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
      {notice ? (
        <p role="status" className="absolute inset-x-4 top-[38%] z-20 rounded-2xl bg-black/75 px-4 py-3 text-center text-sm font-semibold text-amber-50 shadow-lg">
          {notice}
        </p>
      ) : soundOn && !heardTap ? (
        <p role="status" className="absolute inset-x-4 top-[38%] z-20 rounded-2xl bg-black/75 px-4 py-3 text-center text-sm font-semibold text-amber-50 shadow-lg">
          {t('levels3d.tapForSound', { defaultValue: 'Tap once to hear this place' })}
        </p>
      ) : null}
      <div className="absolute inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 flex justify-center px-4">
        <button type="button" onClick={() => select(playable)} className="min-h-12 rounded-full bg-amber-500 px-7 font-semibold text-black shadow-xl">
          {t('levels3d.play', { defaultValue: 'Play level {{n}}', n: playable + 1 })}
        </button>
      </div>
      <BottomNav />
      </>)}
    </div>
  );
}
