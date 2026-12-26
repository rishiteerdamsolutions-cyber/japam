import { useNavigate } from 'react-router-dom';
import { withReturnTo } from '../lib/navigationReturn';
import { LevelsYatra } from '../components/japam3d/LevelsYatra';
import { useUnlockStore } from '../store/unlockStore';
import { useProgressStore } from '../store/progressStore';
import { canEnterLevel, getFirstLockedLevelIndex, needsPlanToEnter } from '../lib/levelGates';
import type { GameMode } from '../types';

export function LevelsPage() {
  const navigate = useNavigate();
  const levelsUnlocked = useUnlockStore((s) => s.levelsUnlocked);
  const getCurrentLevelIndex = useProgressStore((s) => s.getCurrentLevelIndex);

  const handleSelectLevel = (levelIndex: number, mode: GameMode) => {
    const firstLock = getFirstLockedLevelIndex(mode);
    const current = getCurrentLevelIndex(mode);
    const fromLevels = withReturnTo('/levels');
    if (canEnterLevel(levelIndex, current, firstLock, levelsUnlocked)) {
      navigate(`/game?mode=${encodeURIComponent(mode)}&level=${levelIndex}`, { state: fromLevels });
      return;
    }
    if (needsPlanToEnter(levelIndex, firstLock, levelsUnlocked)) {
      navigate('/plans', { state: fromLevels });
    }
  };

  return <LevelsYatra onSelectLevel={handleSelectLevel} />;
}
